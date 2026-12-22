-- ADMIN TRIN 1: roller, rettigheder, invitationer, log og sikre funktioner.
-- Køres mod Lovable Cloud (Postgres). Kan køres igen uden at ændre data.
-- Skemaet kp er ikke tilgængeligt udefra (PostgREST viser kun public).

create schema if not exists kp;
revoke all on schema kp from public, anon;
grant usage on schema kp to authenticated, service_role;

-- ------------------------------------------------------------------ tabeller
create table if not exists public.kp_profiler (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  fornavn text not null default '' check (length(fornavn) <= 80),
  efternavn text not null default '' check (length(efternavn) <= 80),
  aktiv boolean not null default true,
  slutdato date,
  oprettet timestamptz not null default now(),
  sidst_velkommen date
);
create table if not exists public.kp_brugerroller (
  user_id uuid primary key references public.kp_profiler(user_id) on delete cascade,
  rolle text not null check (rolle in ('ceo','digital_arkitekt','butikschef','salgsraadgiver','urmager_guldsmed','marketing','gaest')),
  aendret timestamptz not null default now()
);
create table if not exists public.kp_rolle_rettigheder (
  rolle text not null, omraade text not null, handling text not null,
  primary key (rolle, omraade, handling)
);
create table if not exists public.kp_bruger_rettigheder (
  user_id uuid not null references public.kp_profiler(user_id) on delete cascade,
  omraade text not null, handling text not null, tilladt boolean not null,
  primary key (user_id, omraade, handling)
);
create table if not exists public.kp_invitationer (
  id uuid primary key default gen_random_uuid(),
  email text, fornavn text not null default '', efternavn text not null default '',
  rolle text not null check (rolle in ('ceo','digital_arkitekt','butikschef','salgsraadgiver','urmager_guldsmed','marketing','gaest')),
  slutdato date, token_hash text not null unique,
  oprettet timestamptz not null default now(), oprettet_af uuid,
  udloeber timestamptz not null default now() + interval '3 days',
  brugt_af uuid, brugt timestamptz
);
create table if not exists public.kp_log (
  id bigint generated always as identity primary key,
  tid timestamptz not null default now(),
  bruger_id uuid, bruger text, handling text not null, omraade text,
  detaljer jsonb not null default '{}'::jsonb
);
create index if not exists kp_log_tid on public.kp_log (tid desc);
create table if not exists public.kp_beskeder (
  id bigint generated always as identity primary key,
  til uuid not null references public.kp_profiler(user_id) on delete cascade,
  tekst text not null, oprettet timestamptz not null default now(), laest timestamptz
);
create table if not exists kp.forsoeg (noegle text not null, tid timestamptz not null default now());
create index if not exists forsoeg_noegle on kp.forsoeg (noegle, tid);

alter table public.henvendelser add column if not exists note text;
alter table public.henvendelser add column if not exists bekraeftet timestamptz;
alter table public.henvendelser add column if not exists opdateret timestamptz;
alter table public.henvendelser add column if not exists kort_hash text;
create unique index if not exists henvendelser_kort on public.henvendelser (kort_hash) where kort_hash is not null;

-- ------------------------------------------------------------------ standardrettigheder
delete from public.kp_rolle_rettigheder where true;
insert into public.kp_rolle_rettigheder
select r, o, h from (values
  ('butikschef','produkter','se,opret,rediger,offentliggoer,eksporter,slet'),
  ('butikschef','priser','se,rediger'),
  ('butikschef','import_eksport','se,opret,eksporter'),
  ('butikschef','billeder','se,opret,rediger'),
  ('butikschef','bookinger_salg','se,opret,rediger'),
  ('butikschef','bookinger_service','se,opret,rediger'),
  ('butikschef','henvendelser_salg','se,rediger'),
  ('butikschef','henvendelser_service','se,rediger'),
  ('butikschef','aabningstider','se,opret,rediger,offentliggoer'),
  ('butikschef','medarbejdere','se,opret,rediger,offentliggoer'),
  ('butikschef','statistik','se'),
  ('salgsraadgiver','produkter','se'),
  ('salgsraadgiver','produktstatus','se,rediger'),
  ('salgsraadgiver','bookinger_salg','se,opret,rediger'),
  ('salgsraadgiver','henvendelser_salg','se,rediger'),
  ('urmager_guldsmed','produkter','se'),
  ('urmager_guldsmed','bookinger_service','se,opret,rediger'),
  ('urmager_guldsmed','henvendelser_service','se,rediger'),
  ('marketing','produkter','se'),
  ('marketing','produkttekster','se,rediger'),
  ('marketing','billeder','se,opret,rediger'),
  ('marketing','nyheder','se,opret,rediger,offentliggoer'),
  ('marketing','i_fokus','se,opret,rediger,offentliggoer'),
  ('marketing','kampagner','se,opret,rediger,offentliggoer'),
  ('gaest','produkter','se'),
  ('gaest','statistik','se')
) v(r,o,hs), unnest(string_to_array(hs, ',')) h;
insert into public.kp_rolle_rettigheder values ('butikschef','produktstatus','se'),('butikschef','produktstatus','rediger'),('butikschef','produkttekster','se'),('butikschef','produkttekster','rediger');

-- ------------------------------------------------------------------ hvem er jeg
create or replace function kp.jwt() returns jsonb language sql stable set search_path = '' as
$$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;

create or replace function kp.idag() returns date language sql stable set search_path = '' as
$$ select (now() at time zone 'Europe/Copenhagen')::date $$;

-- Sessionen skal stadig findes (så "log ud af alle enheder" virker med det samme) og må højst være 12 timer gammel
create or replace function kp.session_ok() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.sessions s
    where s.id = nullif(kp.jwt()->>'session_id','')::uuid and s.user_id = nullif(kp.jwt()->>'sub','')::uuid
      and s.created_at > now() - interval '12 hours' and (s.not_after is null or s.not_after > now()))
$$;
create or replace function kp.har_faktor(u uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from auth.mfa_factors f where f.user_id = u and f.status::text = 'verified') $$;

-- Rollen lige nu. Null, hvis brugeren er deaktiveret, udløbet, logget ud eller mangler at bekræfte tofaktorkoden
create or replace function kp.rolle() returns text language sql stable security definer set search_path = '' as $$
  select r.rolle from public.kp_brugerroller r join public.kp_profiler p using (user_id)
  where r.user_id = nullif(kp.jwt()->>'sub','')::uuid and p.aktiv and (p.slutdato is null or p.slutdato >= kp.idag())
    and kp.session_ok()
    and (kp.jwt()->>'aal' = 'aal2' or not (r.rolle in ('ceo','digital_arkitekt') or kp.har_faktor(r.user_id)))
$$;
create or replace function kp.fuld() returns boolean language sql stable security definer set search_path = '' as
$$ select coalesce(kp.rolle() in ('ceo','digital_arkitekt'), false) $$;

-- Har brugeren rettigheden? Rolex er låst for alle. Brugere, log, indstillinger og teknik kan ikke gives til andre roller
create or replace function kp.har(o text, h text) returns boolean language plpgsql stable security definer set search_path = '' as $$
declare r text := kp.rolle(); x boolean;
begin
  if r is null or o = 'rolex' then return false; end if;
  if r = 'digital_arkitekt' then return true; end if;
  if r = 'ceo' then return o <> 'teknik'; end if;
  if o in ('brugere','log','indstillinger','teknik') then return false; end if;
  select tilladt into x from public.kp_bruger_rettigheder where user_id = (kp.jwt()->>'sub')::uuid and omraade = o and handling = h;
  if found then return x; end if;
  return exists (select 1 from public.kp_rolle_rettigheder where rolle = r and omraade = o and handling = h);
end $$;

-- Er loginet bekræftet igen inden for de sidste 5 minutter (tofaktorkode, hvis brugeren har det, ellers adgangskode)?
create or replace function kp.frisk() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from jsonb_array_elements(case jsonb_typeof(kp.jwt()->'amr') when 'array' then kp.jwt()->'amr' else '[]'::jsonb end) a
    where jsonb_typeof(a) = 'object'
      and a->>'method' = case when kp.har_faktor((kp.jwt()->>'sub')::uuid) then 'totp' else 'password' end
      and to_timestamp((a->>'timestamp')::bigint) > now() - interval '5 minutes')
$$;

create or replace function kp.omraade(p_mode text, p_purpose text) returns text language sql immutable set search_path = '' as $$
  select case when p_mode = 'Booking' then 'bookinger_' else 'henvendelser_' end
      || case when coalesce(p_purpose,'') ~* '(service|reparation|repair)' then 'service' else 'salg' end
$$;

create or replace function kp.skriv(p_handling text, p_omraade text default null, p_detaljer jsonb default '{}'::jsonb, p_bruger uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := coalesce(p_bruger, nullif(kp.jwt()->>'sub','')::uuid);
begin
  insert into public.kp_log (bruger_id, bruger, handling, omraade, detaljer)
  values (u, (select email from public.kp_profiler where user_id = u), p_handling, p_omraade, coalesce(p_detaljer,'{}'::jsonb));
end $$;

-- ------------------------------------------------------------------ loggen kan ikke rettes eller slettes af nogen
create or replace function kp.log_laast() returns trigger language plpgsql set search_path = '' as
$$ begin raise exception 'Loggen kan ikke rettes eller slettes'; end $$;
drop trigger if exists kp_log_laast on public.kp_log;
create trigger kp_log_laast before update or delete on public.kp_log for each row execute function kp.log_laast();
drop trigger if exists kp_log_laast_alt on public.kp_log;
create trigger kp_log_laast_alt before truncate on public.kp_log for each statement execute function kp.log_laast();

-- ------------------------------------------------------------------ kun inviterede kan blive oprettet
create or replace function kp.ny_bruger_foer() returns trigger language plpgsql security definer set search_path = '' as $$
declare i public.kp_invitationer; t text := new.raw_user_meta_data->>'kp_invitation';
begin
  select * into i from public.kp_invitationer
   where token_hash = encode(sha256(convert_to(coalesce(t,''),'UTF8')),'hex') and brugt is null and udloeber > now() for update;
  if not found or new.email is null or (i.email is not null and lower(i.email) <> lower(new.email)) then
    raise exception 'Oprettelse kræver en gyldig invitation';
  end if;
  update public.kp_invitationer set brugt = now(), brugt_af = new.id, email = lower(new.email) where id = i.id;
  new.raw_user_meta_data := coalesce(new.raw_user_meta_data,'{}'::jsonb) - 'kp_invitation';
  return new;
end $$;
create or replace function kp.ny_bruger_efter() returns trigger language plpgsql security definer set search_path = '' as $$
declare i public.kp_invitationer;
begin
  select * into strict i from public.kp_invitationer where brugt_af = new.id;
  insert into public.kp_profiler (user_id, email, fornavn, efternavn, slutdato) values (new.id, lower(new.email), i.fornavn, i.efternavn, i.slutdato);
  insert into public.kp_brugerroller (user_id, rolle) values (new.id, i.rolle);
  perform kp.skriv('bruger oprettet', 'brugere', jsonb_build_object('rolle', i.rolle), new.id);
  if i.rolle in ('ceo','digital_arkitekt') then perform kp.giv_besked(new.id, 'har fået fuld adgang som ' || kp.rollenavn(i.rolle)); end if;
  return new;
end $$;

create or replace function kp.rollenavn(r text) returns text language sql immutable set search_path = '' as $$
  select case r when 'ceo' then 'CEO' when 'digital_arkitekt' then 'Digital Arkitekt' when 'butikschef' then 'Butikschef' when 'salgsraadgiver' then 'Salgsrådgiver'
    when 'urmager_guldsmed' then 'Urmager og guldsmed' when 'marketing' then 'Marketing' else 'Gæst' end $$;
-- Besked til alle CEO'er, når nogen får eller mister fuld adgang
create or replace function kp.giv_besked(p_user uuid, p_tekst text) returns void language sql security definer set search_path = '' as $$
  insert into public.kp_beskeder (til, tekst)
  select r.user_id, coalesce(nullif(trim(p.fornavn || ' ' || p.efternavn), ''), p.email) || ' ' || p_tekst
  from public.kp_brugerroller r, public.kp_profiler p where r.rolle = 'ceo' and p.user_id = p_user
$$;
drop trigger if exists kp_ny_bruger_foer on auth.users;
create trigger kp_ny_bruger_foer before insert on auth.users for each row execute function kp.ny_bruger_foer();
drop trigger if exists kp_ny_bruger_efter on auth.users;
create trigger kp_ny_bruger_efter after insert on auth.users for each row execute function kp.ny_bruger_efter();

-- Alle login logges i selve databasen, uanset hvor de kommer fra
create or replace function kp.log_login() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then perform kp.skriv('login', 'login', jsonb_build_object('session', left(new.id::text, 8)), new.user_id);
  elsif new.aal::text = 'aal2' and old.aal::text is distinct from 'aal2' then perform kp.skriv('tofaktorkode godkendt', 'login', jsonb_build_object('session', left(new.id::text, 8)), new.user_id);
  end if;
  return new;
exception when others then raise warning 'kp.log_login: %', sqlerrm; return new;
end $$;
drop trigger if exists kp_log_login on auth.sessions;
create trigger kp_log_login after insert or update of aal on auth.sessions for each row execute function kp.log_login();

-- ------------------------------------------------------------------ row level security på alle tabeller
alter table public.kp_profiler enable row level security;
alter table public.kp_brugerroller enable row level security;
alter table public.kp_rolle_rettigheder enable row level security;
alter table public.kp_bruger_rettigheder enable row level security;
alter table public.kp_invitationer enable row level security;
alter table public.kp_log enable row level security;
alter table public.kp_beskeder enable row level security;
alter table public.henvendelser enable row level security;
alter table public.nyhedsbrev enable row level security;
alter table public.nyheder enable row level security;
alter table kp.forsoeg enable row level security;

revoke all on public.kp_profiler, public.kp_brugerroller, public.kp_rolle_rettigheder, public.kp_bruger_rettigheder, public.kp_invitationer, public.kp_log, public.kp_beskeder from anon, authenticated;
revoke all on public.henvendelser, public.nyhedsbrev, public.nyheder from anon, authenticated;
revoke all on kp.forsoeg from anon, authenticated;
revoke update, delete, truncate on public.kp_log from service_role;
grant select on public.kp_profiler, public.kp_brugerroller, public.kp_rolle_rettigheder, public.kp_bruger_rettigheder, public.kp_log, public.kp_beskeder to authenticated;
grant select (id, email, fornavn, efternavn, rolle, slutdato, oprettet, udloeber, brugt) on public.kp_invitationer to authenticated;
grant select (id, created_at, mode, name, email, phone, purpose, variant, date, time, subject, brand, message, details, status, note, bekraeftet, opdateret) on public.henvendelser to authenticated;
grant select on public.nyhedsbrev to authenticated;
grant select on public.nyheder to anon;
grant select, insert, update, delete on public.nyheder to authenticated;

do $$ declare p record; begin
  for p in select policyname, tablename from pg_policies where schemaname = 'public' and (tablename like 'kp\_%' or tablename in ('henvendelser','nyhedsbrev','nyheder')) loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop; end $$;
create policy "Egen profil eller fuld adgang" on public.kp_profiler for select to authenticated using ((kp.rolle() is not null and user_id = (select auth.uid())) or kp.fuld());
create policy "Egen rolle eller fuld adgang" on public.kp_brugerroller for select to authenticated using ((kp.rolle() is not null and user_id = (select auth.uid())) or kp.fuld());
create policy "Standardrettigheder for aktive brugere" on public.kp_rolle_rettigheder for select to authenticated using ((select kp.rolle()) is not null);
create policy "Egne rettigheder eller fuld adgang" on public.kp_bruger_rettigheder for select to authenticated using ((kp.rolle() is not null and user_id = (select auth.uid())) or kp.fuld());
create policy "Kun fuld adgang" on public.kp_invitationer for select to authenticated using ((select kp.fuld()));
create policy "Kun fuld adgang" on public.kp_log for select to authenticated using ((select kp.fuld()));
create policy "Egne beskeder" on public.kp_beskeder for select to authenticated using ((select kp.rolle()) is not null and til = (select auth.uid()));
create policy "Efter rettighed" on public.henvendelser for select to authenticated using (kp.har(kp.omraade(mode, purpose), 'se'));
create policy "Efter rettighed" on public.nyhedsbrev for select to authenticated using ((select kp.har('nyhedsbrev', 'se')));
create policy "Alle kan se publicerede nyheder" on public.nyheder for select to anon, authenticated using (publiceret);
create policy "Se alle nyheder" on public.nyheder for select to authenticated using ((select kp.har('nyheder', 'se')));
create policy "Opret nyheder" on public.nyheder for insert to authenticated with check ((select kp.har('nyheder', 'opret')) and (not publiceret or (select kp.har('nyheder', 'offentliggoer'))));
create policy "Rediger nyheder" on public.nyheder for update to authenticated using ((select kp.har('nyheder', 'rediger')) and (not publiceret or (select kp.har('nyheder', 'offentliggoer')))) with check ((select kp.har('nyheder', 'rediger')) and (not publiceret or (select kp.har('nyheder', 'offentliggoer'))));
create policy "Slet nyheder" on public.nyheder for delete to authenticated using ((select kp.har('nyheder', 'slet')) and (select kp.frisk()));

-- ------------------------------------------------------------------ funktioner til admin (rettigheden kontrolleres i hver funktion)
create or replace function kp.kraev(ok boolean, besked text) returns void language plpgsql set search_path = '' as
$$ begin if ok is not true then raise exception '%', besked using errcode = '42501'; end if; end $$;
create or replace function kp.kraev_frisk() returns void language plpgsql set search_path = '' as
$$ begin if kp.frisk() is not true then raise exception 'BEKRAEFT_LOGIN' using errcode = '42501'; end if; end $$;
-- Fælles kontrol ved ændring af en bruger: fuld adgang, ikke sig selv, og aldrig den sidste aktive med fuld adgang uden slutdato
create or replace function kp.kraev_bruger(p_user uuid, mister_fuld boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform kp.kraev(kp.fuld(), 'Du har ikke adgang til brugere');
  perform kp.kraev(p_user <> (kp.jwt()->>'sub')::uuid, 'Du kan ikke ændre din egen adgang. Bed en anden med fuld adgang om det');
  perform pg_advisory_xact_lock(18870101);
  perform kp.kraev(exists (select 1 from public.kp_profiler where user_id = p_user), 'Brugeren findes ikke');
  if mister_fuld and exists (select 1 from public.kp_brugerroller where user_id = p_user and rolle in ('ceo','digital_arkitekt'))
     and not exists (select 1 from public.kp_brugerroller r join public.kp_profiler p using (user_id)
        where r.rolle in ('ceo','digital_arkitekt') and p.aktiv and p.slutdato is null and r.user_id <> p_user) then
    raise exception 'Den sidste aktive bruger med fuld adgang kan ikke fjernes, deaktiveres eller nedgraderes' using errcode = '42501';
  end if;
end $$;

create or replace function public.adm_mig() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := nullif(kp.jwt()->>'sub','')::uuid; r text; aktuel text := kp.rolle(); p public.kp_profiler;
begin
  select * into p from public.kp_profiler where user_id = u;
  select rolle into r from public.kp_brugerroller where user_id = u;
  if p.user_id is null or not p.aktiv or (p.slutdato is not null and p.slutdato < kp.idag()) or not kp.session_ok() then return jsonb_build_object('adgang', false); end if;
  if aktuel is null then return jsonb_build_object('adgang', false, 'tofaktor', case when kp.har_faktor(u) then 'kode' else 'opsaet' end); end if;
  return jsonb_build_object('adgang', true, 'id', u, 'email', p.email, 'fornavn', p.fornavn, 'efternavn', p.efternavn, 'rolle', r, 'rollenavn', kp.rollenavn(r),
    'fuld', kp.fuld(), 'harTofaktor', kp.har_faktor(u), 'slutdato', p.slutdato, 'foersteBesoegIdag', p.sidst_velkommen is distinct from kp.idag(),
    'rettigheder', (select coalesce(jsonb_agg(o || '.' || h), '[]'::jsonb) from unnest(array['produkter','produktstatus','produkttekster','priser','import_eksport','billeder','bookinger_salg','bookinger_service','henvendelser_salg','henvendelser_service','nyhedsbrev','nyheder','i_fokus','kampagner','aabningstider','medarbejdere','statistik','indstillinger','brugere','log','teknik']) o,
        unnest(array['se','opret','rediger','offentliggoer','eksporter','slet']) h where kp.har(o, h)),
    'nyeBookinger', (select count(*) from public.henvendelser x where x.mode = 'Booking' and x.status = 'Ny' and kp.har(kp.omraade(x.mode, x.purpose), 'se')),
    'nyeHenvendelser', (select count(*) from public.henvendelser x where x.mode <> 'Booking' and x.status = 'Ny' and kp.har(kp.omraade(x.mode, x.purpose), 'se')),
    'maaSeBookinger', kp.har('bookinger_salg','se') or kp.har('bookinger_service','se'), 'maaSeHenvendelser', kp.har('henvendelser_salg','se') or kp.har('henvendelser_service','se'),
    'beskeder', (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'tekst', b.tekst, 'tid', b.oprettet) order by b.id desc), '[]'::jsonb) from public.kp_beskeder b where b.til = u and b.laest is null));
end $$;
create or replace function public.adm_set_velkommen() returns void language sql security definer set search_path = '' as
$$ update public.kp_profiler set sidst_velkommen = kp.idag() where user_id = nullif(kp.jwt()->>'sub','')::uuid and kp.rolle() is not null $$;
create or replace function public.adm_besked_laest(p_id bigint) returns void language sql security definer set search_path = '' as
$$ update public.kp_beskeder set laest = now() where id = p_id and til = nullif(kp.jwt()->>'sub','')::uuid and kp.rolle() is not null $$;

create or replace function public.adm_brugere() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform kp.kraev(kp.fuld(), 'Du har ikke adgang til brugere');
  return jsonb_build_object(
    'brugere', (select coalesce(jsonb_agg(jsonb_build_object('id', p.user_id, 'email', p.email, 'fornavn', p.fornavn, 'efternavn', p.efternavn, 'aktiv', p.aktiv, 'slutdato', p.slutdato,
        'udloebet', coalesce(p.slutdato < kp.idag(), false), 'rolle', r.rolle, 'tofaktor', kp.har_faktor(p.user_id), 'enheder', (select count(*) from auth.sessions s where s.user_id = p.user_id),
        'sidstLogin', (select max(l.tid) from public.kp_log l where l.bruger_id = p.user_id and l.handling = 'login'),
        'afvigelser', (select coalesce(jsonb_agg(jsonb_build_object('omraade', x.omraade, 'handling', x.handling, 'tilladt', x.tilladt)), '[]'::jsonb) from public.kp_bruger_rettigheder x where x.user_id = p.user_id)
      ) order by p.fornavn, p.email), '[]'::jsonb) from public.kp_profiler p join public.kp_brugerroller r using (user_id)),
    'invitationer', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'email', i.email, 'fornavn', i.fornavn, 'efternavn', i.efternavn, 'rolle', i.rolle, 'udloeber', i.udloeber) order by i.oprettet desc), '[]'::jsonb)
        from public.kp_invitationer i where i.brugt is null and i.udloeber > now()),
    'standard', (select jsonb_object_agg(rolle, l) from (select rolle, jsonb_agg(omraade || '.' || handling) l from public.kp_rolle_rettigheder group by rolle) s));
end $$;

create or replace function public.adm_inviter(p_email text, p_fornavn text, p_efternavn text, p_rolle text default 'gaest', p_slutdato date default null) returns text
language plpgsql security definer set search_path = '' as $$
declare t text := encode(extensions.gen_random_bytes(32), 'hex'); e text := lower(trim(p_email));
begin
  perform kp.kraev(kp.fuld(), 'Du har ikke adgang til at invitere brugere');
  perform kp.kraev_frisk();
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(e) > 200 then raise exception 'Skriv en gyldig e-mailadresse'; end if;
  if length(trim(coalesce(p_fornavn,''))) = 0 then raise exception 'Skriv et fornavn'; end if;
  if p_slutdato is not null and p_slutdato < kp.idag() then raise exception 'Slutdatoen er passeret'; end if;
  if exists (select 1 from public.kp_profiler where email = e) then raise exception 'Der er allerede en bruger med den e-mailadresse'; end if;
  delete from public.kp_invitationer where email = e and brugt is null;
  insert into public.kp_invitationer (email, fornavn, efternavn, rolle, slutdato, token_hash, oprettet_af)
  values (e, left(trim(p_fornavn),80), left(trim(coalesce(p_efternavn,'')),80), coalesce(p_rolle,'gaest'), p_slutdato, encode(sha256(convert_to(t,'UTF8')),'hex'), (kp.jwt()->>'sub')::uuid);
  perform kp.skriv('bruger inviteret', 'brugere', jsonb_build_object('email', e, 'rolle', p_rolle));
  return t;
end $$;
create or replace function public.adm_invitation_fortryd(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare e text;
begin
  perform kp.kraev(kp.fuld(), 'Du har ikke adgang til brugere');
  delete from public.kp_invitationer where id = p_id and brugt is null returning email into e;
  perform kp.skriv('invitation trukket tilbage', 'brugere', jsonb_build_object('email', e));
end $$;

create or replace function public.adm_skift_rolle(p_user uuid, p_rolle text) returns void language plpgsql security definer set search_path = '' as $$
declare gl text; full_ny boolean := p_rolle in ('ceo','digital_arkitekt');
begin
  perform kp.kraev_bruger(p_user, not full_ny);
  perform kp.kraev_frisk();
  select rolle into gl from public.kp_brugerroller where user_id = p_user;
  if gl = p_rolle then return; end if;
  -- Beskeden sendes både før og efter, så en CEO, der selv skiftes, også får den
  if gl in ('ceo','digital_arkitekt') and not full_ny then perform kp.giv_besked(p_user, 'har mistet fuld adgang og er nu ' || kp.rollenavn(p_rolle)); end if;
  update public.kp_brugerroller set rolle = p_rolle, aendret = now() where user_id = p_user;
  delete from public.kp_bruger_rettigheder where user_id = p_user;
  if full_ny and gl not in ('ceo','digital_arkitekt') then perform kp.giv_besked(p_user, 'har fået fuld adgang som ' || kp.rollenavn(p_rolle)); end if;
  perform kp.skriv('rolle ændret', 'brugere', jsonb_build_object('bruger', (select email from public.kp_profiler where user_id = p_user), 'fra', gl, 'til', p_rolle));
end $$;

create or replace function public.adm_saet_rettighed(p_user uuid, p_omraade text, p_handling text, p_tilladt boolean) returns void language plpgsql security definer set search_path = '' as $$
declare r text;
begin
  perform kp.kraev_bruger(p_user, false);
  perform kp.kraev_frisk();
  select rolle into r from public.kp_brugerroller where user_id = p_user;
  perform kp.kraev(r not in ('ceo','digital_arkitekt'), 'Brugere med fuld adgang kan ikke tilpasses. Skift rollen i stedet');
  perform kp.kraev(p_omraade in ('produkter','produktstatus','produkttekster','priser','import_eksport','billeder','bookinger_salg','bookinger_service','henvendelser_salg','henvendelser_service','nyhedsbrev','nyheder','i_fokus','kampagner','aabningstider','medarbejdere','statistik'), 'Området kan ikke gives til andre roller');
  perform kp.kraev(p_handling in ('se','opret','rediger','offentliggoer','eksporter','slet'), 'Ukendt rettighed');
  -- Samme som rollens standard gemmes ikke som en afvigelse
  if p_tilladt is null or p_tilladt = exists (select 1 from public.kp_rolle_rettigheder where rolle = r and omraade = p_omraade and handling = p_handling) then
    delete from public.kp_bruger_rettigheder where user_id = p_user and omraade = p_omraade and handling = p_handling;
  else
    insert into public.kp_bruger_rettigheder values (p_user, p_omraade, p_handling, p_tilladt) on conflict (user_id, omraade, handling) do update set tilladt = excluded.tilladt;
  end if;
  perform kp.skriv('rettighed ændret', 'brugere', jsonb_build_object('bruger', (select email from public.kp_profiler where user_id = p_user), 'ret', p_omraade || '.' || p_handling, 'tilladt', p_tilladt));
end $$;

create or replace function public.adm_saet_slutdato(p_user uuid, p_dato date) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform kp.kraev_bruger(p_user, p_dato is not null);
  perform kp.kraev_frisk();
  update public.kp_profiler set slutdato = p_dato where user_id = p_user;
  perform kp.skriv('slutdato ændret', 'brugere', jsonb_build_object('bruger', (select email from public.kp_profiler where user_id = p_user), 'slutdato', p_dato));
end $$;
create or replace function public.adm_saet_aktiv(p_user uuid, p_aktiv boolean) returns void language plpgsql security definer set search_path = '' as $$
declare f boolean;
begin
  perform kp.kraev_bruger(p_user, not p_aktiv);
  perform kp.kraev_frisk();
  select rolle in ('ceo','digital_arkitekt') into f from public.kp_brugerroller where user_id = p_user;
  update public.kp_profiler set aktiv = p_aktiv where user_id = p_user;
  if not p_aktiv then delete from auth.sessions where user_id = p_user; end if;
  if f then perform kp.giv_besked(p_user, case when p_aktiv then 'er aktiveret igen og har fuld adgang' else 'er deaktiveret og har mistet fuld adgang' end); end if;
  perform kp.skriv(case when p_aktiv then 'bruger aktiveret' else 'bruger deaktiveret' end, 'brugere', jsonb_build_object('bruger', (select email from public.kp_profiler where user_id = p_user)));
end $$;
create or replace function public.adm_log_ud_alle(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform kp.kraev(kp.rolle() is not null and (kp.fuld() or p_user = (kp.jwt()->>'sub')::uuid), 'Du har ikke adgang til brugere');
  delete from auth.sessions where user_id = p_user;
  perform kp.skriv('logget ud af alle enheder', 'brugere', jsonb_build_object('bruger', (select email from public.kp_profiler where user_id = p_user)));
end $$;
create or replace function public.adm_nulstil_tofaktor(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform kp.kraev_bruger(p_user, false);
  perform kp.kraev_frisk();
  delete from auth.mfa_factors where user_id = p_user;
  delete from auth.sessions where user_id = p_user;
  perform kp.skriv('tofaktorlogin nulstillet', 'brugere', jsonb_build_object('bruger', (select email from public.kp_profiler where user_id = p_user)));
end $$;
create or replace function public.adm_fjern_bruger(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
declare e text;
begin
  perform kp.kraev_bruger(p_user, true);
  perform kp.kraev_frisk();
  select email into e from public.kp_profiler where user_id = p_user;
  if exists (select 1 from public.kp_brugerroller where user_id = p_user and rolle in ('ceo','digital_arkitekt')) then perform kp.giv_besked(p_user, 'er fjernet og har mistet fuld adgang'); end if;
  delete from auth.users where id = p_user;
  perform kp.skriv('bruger fjernet', 'brugere', jsonb_build_object('bruger', e));
end $$;
create or replace function public.adm_log(p_foer bigint default null, p_antal int default 50) returns setof public.kp_log language plpgsql stable security definer set search_path = '' as $$
begin
  perform kp.kraev(kp.har('log','se'), 'Du har ikke adgang til loggen');
  return query select * from public.kp_log where p_foer is null or id < p_foer order by id desc limit least(greatest(p_antal,1),200);
end $$;

-- Bookinger og henvendelser
create or replace function public.adm_henvendelse_opdater(p_id uuid, p_status text, p_date text default null, p_time text default null, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare h public.henvendelser; flyttet boolean;
begin
  select * into h from public.henvendelser where id = p_id for update;
  perform kp.kraev(h.id is not null and kp.har(kp.omraade(h.mode, h.purpose), 'rediger'), 'Du har ikke adgang til at ændre denne henvendelse');
  if p_status is not null and p_status not in ('Ny','I gang','Bekræftet','Aflyst','Afsluttet') then raise exception 'Ukendt status'; end if;
  if p_date is not null and p_date !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Ugyldig dato'; end if;
  if p_time is not null and p_time !~ '^\d{2}[:.]\d{2}$' then raise exception 'Ugyldigt tidspunkt'; end if;
  flyttet := (p_date is not null and p_date is distinct from h.date) or (p_time is not null and p_time is distinct from h.time);
  update public.henvendelser set status = coalesce(p_status, status), date = coalesce(p_date, date), time = coalesce(p_time, time), note = coalesce(left(p_note, 4000), note),
    bekraeftet = case when p_status = 'Bekræftet' then coalesce(bekraeftet, now()) when p_status is not null then null else bekraeftet end, opdateret = now() where id = p_id;
  perform kp.skriv(case when flyttet then 'booking flyttet' else 'henvendelse opdateret' end, kp.omraade(h.mode, h.purpose), jsonb_build_object('id', left(p_id::text,8), 'status', p_status));
end $$;
create or replace function public.adm_henvendelse_slet(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare h public.henvendelser;
begin
  select * into h from public.henvendelser where id = p_id;
  perform kp.kraev(h.id is not null and kp.har(kp.omraade(h.mode, h.purpose), 'slet'), 'Du har ikke adgang til at slette');
  perform kp.kraev_frisk();
  delete from public.henvendelser where id = p_id;
  perform kp.skriv('henvendelse slettet', kp.omraade(h.mode, h.purpose), jsonb_build_object('id', left(p_id::text,8)));
end $$;
create or replace function public.adm_eksport(p_mode text) returns setof jsonb language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform kp.kraev(kp.har(kp.omraade(p_mode, ''), 'eksporter') or kp.har(kp.omraade(p_mode, 'service'), 'eksporter'), 'Du har ikke adgang til at eksportere kundedata');
  perform kp.kraev_frisk();
  select count(*) into n from public.henvendelser x where (x.mode = 'Booking') = (p_mode = 'Booking') and kp.har(kp.omraade(x.mode, x.purpose), 'eksporter');
  perform kp.skriv('kundedata eksporteret', 'eksport', jsonb_build_object('type', p_mode, 'antal', n));
  return query select to_jsonb(x) - 'kort_hash' - 'details' from public.henvendelser x where (x.mode = 'Booking') = (p_mode = 'Booking') and kp.har(kp.omraade(x.mode, x.purpose), 'eksporter') order by x.created_at desc;
end $$;

-- ------------------------------------------------------------------ kun for serveren (service_role)
create or replace function public.srv_forsoeg(p_noegle text, p_maks int, p_minutter int, p_taeller boolean) returns boolean language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  delete from kp.forsoeg where tid < now() - interval '1 day';
  if p_taeller then insert into kp.forsoeg (noegle) values (left(p_noegle, 200)); end if;
  select count(*) into n from kp.forsoeg where noegle = left(p_noegle, 200) and tid > now() - make_interval(mins => p_minutter);
  return n < p_maks + (case when p_taeller then 1 else 0 end);
end $$;
create or replace function public.srv_nulstil_forsoeg(p_noegle text) returns void language sql security definer set search_path = '' as $$ delete from kp.forsoeg where noegle = left(p_noegle, 200) $$;
create or replace function public.srv_log(p_handling text, p_detaljer jsonb) returns void language sql security definer set search_path = '' as
$$ insert into public.kp_log (bruger, handling, omraade, detaljer) values (p_detaljer->>'email', left(p_handling, 80), 'login', p_detaljer - 'email') $$;
create or replace function public.srv_invitation(p_token text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('email', email, 'fornavn', fornavn, 'efternavn', efternavn, 'rolle', kp.rollenavn(rolle), 'tofaktor', rolle in ('ceo','digital_arkitekt'))
  from public.kp_invitationer where token_hash = encode(sha256(convert_to(p_token,'UTF8')),'hex') and brugt is null and udloeber > now() $$;
create or replace function public.srv_profilnavn(p_user uuid, p_fornavn text, p_efternavn text) returns void language sql security definer set search_path = '' as
$$ update public.kp_profiler set fornavn = left(trim(p_fornavn),80), efternavn = left(trim(p_efternavn),80) where user_id = p_user $$;

-- Offentlige formularer: serveren gemmer, databasen kontrollerer felterne igen
create or replace function public.srv_indsend(p jsonb, p_kort_hash text) returns uuid language plpgsql security definer set search_path = '' as $$
declare i uuid; m text := p->>'mode';
begin
  if m not in ('Booking','Besked') or m is null then raise exception 'Ugyldig type'; end if;
  if length(trim(coalesce(p->>'name',''))) not between 1 and 200 then raise exception 'Navn mangler'; end if;
  if coalesce(p->>'email','') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(p->>'email') > 200 then raise exception 'Ugyldig e-mail'; end if;
  if length(coalesce(p->>'message','')) > 4000 then raise exception 'Beskeden er for lang'; end if;
  if m = 'Booking' then
    if coalesce(p->>'date','') !~ '^\d{4}-\d{2}-\d{2}$' or (p->>'date')::date < kp.idag() or (p->>'date')::date > kp.idag() + 400 then raise exception 'Ugyldig dato'; end if;
    if coalesce(p->>'time','') !~ '^\d{2}[:.]\d{2}$' then raise exception 'Ugyldigt tidspunkt'; end if;
  end if;
  insert into public.henvendelser (mode, name, email, phone, purpose, variant, date, time, subject, brand, message, details, status, kort_hash)
  values (m, left(p->>'name',200), left(p->>'email',200), left(p->>'phone',40), left(p->>'purpose',100), left(p->>'variant',20), left(p->>'date',20), left(p->>'time',10),
    left(p->>'subject',200), left(p->>'brand',100), left(p->>'message',4000), coalesce(p->'details','{}'::jsonb), 'Ny', case when m = 'Booking' then p_kort_hash end)
  returning id into i;
  return i;
end $$;
-- Digitalt besøgskort: kun det, kunden selv må se. Ingen telefon, e-mail eller noter. Udløber dagen efter besøget
create or replace function public.srv_besoegskort(p_kort_hash text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('status', case when status = 'Afsluttet' then 'Bekræftet' when status = 'I gang' then 'Ny' else status end, 'dato', date, 'tid', time, 'formaal', purpose, 'emne', subject, 'maerke', brand, 'rolex', variant = 'rolex', 'en', details->>'lang' = 'en')
  from public.henvendelser where kort_hash = p_kort_hash and mode = 'Booking' and date::date + 1 >= kp.idag() $$;

-- ------------------------------------------------------------------ hvem må kalde hvad
do $$ declare f record; begin
  for f in select p.oid::regprocedure sig, p.proname, n.nspname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where (n.nspname = 'public' and (p.proname like 'adm\_%' or p.proname like 'srv\_%')) or n.nspname = 'kp' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname like 'adm\_%' then execute format('grant execute on function %s to authenticated', f.sig);
    elsif f.proname like 'srv\_%' then execute format('grant execute on function %s to service_role', f.sig); end if;
  end loop; end $$;
-- Bruges i politikkerne ovenfor
grant execute on function kp.jwt(), kp.idag(), kp.rolle(), kp.fuld(), kp.har(text,text), kp.frisk(), kp.omraade(text,text) to authenticated;
grant usage on schema kp to supabase_auth_admin;
grant execute on function kp.ny_bruger_foer(), kp.ny_bruger_efter(), kp.log_login() to supabase_auth_admin;
notify pgrst, 'reload schema';
