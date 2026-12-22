-- TESTTILSTAND: siden er lukket for andre end inviterede, og mails sendes kun til godkendte testadresser.
-- Kræver 01-admin.sql. Kan køres igen uden at ændre data.

-- ------------------------------------------------------------------ tabeller (ingen kan læse eller skrive i dem direkte, kun gennem funktionerne)
create table if not exists public.kp_indstillinger (
  noegle text primary key check (length(noegle) <= 60),
  vaerdi jsonb not null,
  aendret timestamptz not null default now(),
  af uuid
);
create table if not exists public.kp_testadresser (
  email text primary key check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 200),
  oprettet timestamptz not null default now(), af uuid
);
-- Alle mails, siden har sendt eller ville have sendt. Mailens tekst gemmes ikke
create table if not exists public.kp_mails (
  id bigint generated always as identity primary key,
  tid timestamptz not null default now(),
  til text not null check (length(til) <= 200), type text not null check (length(type) <= 60),
  status text not null check (status in ('i gang','sendt','fejlede','ikke sendt – testtilstand','ikke sendt – e-mail er ikke sat op')),
  henvendelse uuid
);
create index if not exists kp_mails_tid on public.kp_mails (tid desc);
alter table public.kp_indstillinger enable row level security;
alter table public.kp_testadresser enable row level security;
alter table public.kp_mails enable row level security;
revoke all on public.kp_indstillinger, public.kp_testadresser, public.kp_mails from anon, authenticated;

-- Slået til fra starten. "lanceret" kan ikke ændres fra admin: det sættes først, når siden lanceres
insert into public.kp_indstillinger (noegle, vaerdi) values ('testtilstand', 'true'), ('lanceret', 'false'),
  ('testside_noegle', to_jsonb(encode(extensions.gen_random_bytes(32), 'hex'))) on conflict (noegle) do nothing;

create or replace function kp.indstilling(p text) returns jsonb language sql stable security definer set search_path = '' as
$$ select vaerdi from public.kp_indstillinger where noegle = p $$;
-- Mangler indstillingen, gælder testtilstand
create or replace function kp.test() returns boolean language sql stable security definer set search_path = '' as
$$ select coalesce(kp.indstilling('testtilstand'), 'true'::jsonb) <> 'false'::jsonb $$;
create or replace function kp.saet(p text, v jsonb) returns void language sql security definer set search_path = '' as $$
  insert into public.kp_indstillinger (noegle, vaerdi, af) values (p, v, nullif(kp.jwt()->>'sub','')::uuid)
  on conflict (noegle) do update set vaerdi = excluded.vaerdi, aendret = now(), af = excluded.af $$;

-- ------------------------------------------------------------------ admin: kun CEO og Digital Arkitekt
create or replace function public.adm_testtilstand() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform kp.kraev(kp.fuld(), 'Du har ikke adgang til testtilstand');
  return jsonb_build_object('til', kp.test(), 'lanceret', kp.indstilling('lanceret') = 'true'::jsonb, 'kodeSat', kp.indstilling('testside_kode') is not null,
    'adresser', (select coalesce(jsonb_agg(email order by email), '[]'::jsonb) from public.kp_testadresser),
    'mails', (select coalesce(jsonb_agg(to_jsonb(m) order by m.id desc), '[]'::jsonb) from (select id, tid, til, type, status from public.kp_mails order by id desc limit 50) m));
end $$;
create or replace function public.adm_testtilstand_saet(p_til boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform kp.kraev(kp.fuld(), 'Du har ikke adgang til testtilstand');
  if p_til is null then raise exception 'Vælg til eller fra'; end if;
  perform kp.kraev(p_til or kp.indstilling('lanceret') = 'true'::jsonb, 'Testtilstand kan først slås fra, når siden lanceres');
  perform kp.kraev_frisk();
  perform kp.saet('testtilstand', to_jsonb(p_til));
  perform kp.skriv(case when p_til then 'testtilstand slået til' else 'testtilstand slået fra' end, 'testtilstand');
end $$;
-- Adgangskoden til testsiden gemmes kun som en kode, der ikke kan regnes tilbage. En ny adgangskode lukker alle, der brugte den gamle, ude
create or replace function public.adm_testside_kode(p_kode text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform kp.kraev(kp.fuld(), 'Du har ikke adgang til testtilstand');
  if length(trim(coalesce(p_kode, ''))) < 8 or length(p_kode) > 72 then raise exception 'Adgangskoden til testsiden skal være på mindst 8 tegn'; end if;
  perform kp.saet('testside_kode', to_jsonb(extensions.crypt(trim(p_kode), extensions.gen_salt('bf', 8))));
  perform kp.saet('testside_noegle', to_jsonb(encode(extensions.gen_random_bytes(32), 'hex')));
  perform kp.skriv('adgangskode til testsiden ændret', 'testtilstand');
end $$;
create or replace function public.adm_testadresse(p_email text, p_fjern boolean default false) returns void language plpgsql security definer set search_path = '' as $$
declare e text := lower(trim(coalesce(p_email, '')));
begin
  perform kp.kraev(kp.fuld(), 'Du har ikke adgang til testtilstand');
  if p_fjern then delete from public.kp_testadresser where email = e;
  else
    if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(e) > 200 then raise exception 'Skriv en gyldig e-mailadresse, fx navn@mail.dk'; end if;
    insert into public.kp_testadresser (email, af) values (e, (kp.jwt()->>'sub')::uuid) on conflict do nothing;
  end if;
  perform kp.skriv(case when p_fjern then 'testadresse fjernet' else 'testadresse tilføjet' end, 'testtilstand', jsonb_build_object('email', e));
end $$;

-- ------------------------------------------------------------------ kun for serveren
create or replace function public.srv_testside() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('til', kp.test(), 'noegle', kp.indstilling('testside_noegle') #>> '{}', 'kodeSat', kp.indstilling('testside_kode') is not null) $$;
-- "testside_kontrol" er en tidsbegrænset kode til den automatiske kontrol af testsiden (kun hash og udløb gemmes)
create or replace function public.srv_testside_tjek(p_kode text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select extensions.crypt(trim(p_kode), k) = k from (select kp.indstilling('testside_kode') #>> '{}' k) x), false)
    or coalesce((select v->>'hash' = encode(sha256(convert_to(trim(p_kode), 'UTF8')), 'hex') and (v->>'udloeber')::timestamptz > now() from (select kp.indstilling('testside_kontrol') v) x), false) $$;
-- Alle mails skal forbi her først. I testtilstand må der kun sendes til de godkendte adresser. Giver mailens nummer, når den må sendes, ellers null
create or replace function public.srv_mail_start(p_til text, p_type text, p_opsat boolean, p_henvendelse uuid default null) returns bigint language plpgsql security definer set search_path = '' as $$
declare e text := lower(trim(coalesce(p_til, ''))); s text; i bigint;
begin
  s := case when kp.test() and not exists (select 1 from public.kp_testadresser where email = e) then 'ikke sendt – testtilstand'
            when not p_opsat then 'ikke sendt – e-mail er ikke sat op' else 'i gang' end;
  insert into public.kp_mails (til, type, status, henvendelse) values (left(e, 200), left(p_type, 60), s, p_henvendelse) returning id into i;
  return case when s = 'i gang' then i end;
end $$;
create or replace function public.srv_mail_slut(p_id bigint, p_ok boolean) returns void language sql security definer set search_path = '' as
$$ update public.kp_mails set status = case when p_ok then 'sendt' else 'fejlede' end where id = p_id and status = 'i gang' $$;

create or replace function public.srv_har_bruger(p_email text) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.kp_profiler where email = lower(trim(p_email)) and aktiv) $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where (n.nspname = 'public' and (p.proname like 'adm\_test%' or p.proname like 'srv\_testside%' or p.proname like 'srv\_mail%' or p.proname = 'srv_har_bruger')) or (n.nspname = 'kp' and p.proname in ('indstilling','test','saet')) loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname like 'adm\_%' then execute format('grant execute on function %s to authenticated', f.sig);
    elsif f.proname like 'srv\_%' then execute format('grant execute on function %s to service_role', f.sig); end if;
  end loop; end $$;
notify pgrst, 'reload schema';
