-- ADMIN TRIN 4: BOOKINGER. Ét sted til alle bookinger (Butik, Rolex og dem, personalet opretter), ledige tider, spærringer og beskeder.
-- Kræver 01 til 04. Kan køres igen uden at ændre data.
-- Begge offentlige forløb gemte allerede i public.henvendelser. Rækkerne bliver, hvor de er, og får kilde, varighed og version.

-- ------------------------------------------------------------------ hjælpere: klokkeslæt som minutter
create or replace function kp.minut(t text) returns int language sql immutable strict set search_path = '' as $$
  select case when t ~ '^([01]\d|2[0-3])[:.][0-5]\d$' or t in ('24:00') then left(t, 2)::int * 60 + right(t, 2)::int end $$;
create or replace function kp.klokken(m int) returns text language sql immutable strict set search_path = '' as $$ select lpad((m / 60)::text, 2, '0') || ':' || lpad((m % 60)::text, 2, '0') $$;
create or replace function kp.moede_start(p_dato text, p_tid text) returns timestamptz language sql stable set search_path = '' as $$
  select case when p_dato ~ '^\d{4}-\d{2}-\d{2}$' then (p_dato::date + make_interval(mins => kp.minut(p_tid))) at time zone 'Europe/Copenhagen' end $$;
-- Bookinger, der er begyndt på engelsk, gemmes med det danske navn, så personalet kan filtrere på det
create or replace function kp.formaal_da(t text) returns text language sql immutable set search_path = '' as $$
  select case t when 'See or try on a watch' then 'Se eller prøve et ur' when 'Jewellery' then 'Smykker' when 'Wedding rings' then 'Vielsesringe' when 'Service or repair' then 'Service eller reparation' when 'Something else' then 'Andet' else t end $$;

-- ------------------------------------------------------------------ tabeller
alter table public.henvendelser add column if not exists kilde text;
alter table public.henvendelser add column if not exists ansvarlig uuid references public.kp_profiler(user_id) on delete set null;
alter table public.henvendelser add column if not exists varighed int;
alter table public.henvendelser add column if not exists oprettet_af text;
alter table public.henvendelser add column if not exists version int not null default 1;
create index if not exists henvendelser_dato on public.henvendelser (date) where mode = 'Booking';
create table if not exists public.kp_spaerringer (
  id bigint generated always as identity primary key,
  dato date not null, fra int not null check (fra between 0 and 1439), til int not null check (til between 1 and 1440),
  grund text not null default '' check (length(grund) <= 200), oprettet timestamptz not null default now(), af text,
  check (til > fra)
);
create index if not exists kp_spaerringer_dato on public.kp_spaerringer (dato);
create index if not exists kp_mails_henvendelse on public.kp_mails (henvendelse) where henvendelse is not null;
alter table public.kp_spaerringer enable row level security;
revoke all on public.kp_spaerringer from anon, authenticated;
-- Kundeoplysninger hentes kun gennem funktionerne nedenfor, så det altid kan logges, hvem der har set dem
revoke all on public.henvendelser from anon, authenticated;
drop policy if exists "Efter rettighed" on public.henvendelser;

insert into public.kp_indstillinger (noegle, vaerdi) values ('kort_noegle', to_jsonb(encode(extensions.gen_random_bytes(32), 'hex'))) on conflict (noegle) do nothing;

-- Samler de eksisterende bookinger. Antallet før og efter gemmes, så det kan ses, at ingen er gået tabt
do $$ declare foer int; r jsonb; begin
  if exists (select 1 from public.kp_indstillinger where noegle = 'bookinger_samlet') then return; end if;
  select count(*) into foer from public.henvendelser where mode = 'Booking';
  update public.henvendelser set kilde = case when variant = 'rolex' then 'Rolex' else 'Butik' end, varighed = 60, time = replace(time, '.', ':'), purpose = kp.formaal_da(purpose),
    status = case status when 'Afsluttet' then 'Gennemført' when 'I gang' then 'Ny' else status end where mode = 'Booking';
  select jsonb_build_object('foer', foer, 'efter', count(*), 'butik', count(*) filter (where kilde = 'Butik'), 'rolex', count(*) filter (where kilde = 'Rolex'), 'tid', now()) into r from public.henvendelser where mode = 'Booking';
  if (r->>'efter')::int <> foer then raise exception 'Antallet af bookinger passer ikke'; end if;
  insert into public.kp_indstillinger (noegle, vaerdi) values ('bookinger_samlet', r);
end $$;
alter table public.henvendelser drop constraint if exists henvendelser_booking_ok;
alter table public.henvendelser add constraint henvendelser_booking_ok check (mode <> 'Booking' or (status in ('Ny','Bekræftet','Gennemført','Aflyst','Udeblevet') and (kilde is null or kilde in ('Butik','Rolex','Personale'))));

-- ------------------------------------------------------------------ indstillinger og ledige tider (samme regler for begge forløb og for personalet)
create or replace function kp.moeder() returns jsonb language sql stable security definer set search_path = '' as $$
  select '{"laengde":60,"foerste":null,"sidste":null,"pause":0,"samtidige":1,"varsel":120,"butik_mail":null}'::jsonb || coalesce(kp.indstilling('moeder'), '{}'::jsonb) $$;
create or replace function kp.maa_booking(p_purpose text, p_handling text) returns boolean language sql stable security definer set search_path = '' as $$ select kp.har(kp.omraade('Booking', p_purpose), p_handling) $$;

-- Er der plads fra p_fra og p_laengde minutter frem? Pausen lægges efter hvert møde
create or replace function kp.er_ledig(p_dato date, p_fra int, p_laengde int, p_uden uuid, p_pause int, p_samtidige int) returns boolean language sql stable security definer set search_path = '' as $$
  with b as (select kp.minut(h.time) fra, kp.minut(h.time) + coalesce(h.varighed, 60) + p_pause til from public.henvendelser h
      where h.mode = 'Booking' and h.date = p_dato::text and h.status in ('Ny','Bekræftet','Gennemført') and h.id is distinct from p_uden
        and kp.minut(h.time) < p_fra + p_laengde + p_pause and p_fra < kp.minut(h.time) + coalesce(h.varighed, 60) + p_pause)
  select not exists (select 1 from public.kp_spaerringer s where s.dato = p_dato and s.fra < p_fra + p_laengde and p_fra < s.til)
    and coalesce((select max((select count(*) from b y where y.fra <= x.p and y.til > x.p)) from (select greatest(fra, p_fra) p from b) x), 0) < p_samtidige $$;
-- Dagens ledige tider. Åbningstiden kommer fra sidens åbningstider (flyttes til databasen i trin 6)
create or replace function kp.ledige(p_dato date, p_aaben int, p_luk int, p_uden uuid default null, p_laengde int default null) returns setof text language sql stable security definer set search_path = '' as $$
  with m as (select coalesce(p_laengde, (v->>'laengde')::int) l, (v->>'laengde')::int + (v->>'pause')::int trin, (v->>'pause')::int pause, (v->>'samtidige')::int samtidige, (v->>'varsel')::int varsel,
      greatest(p_aaben, coalesce(kp.minut(v->>'foerste'), 0)) foerste, coalesce(kp.minut(v->>'sidste'), 1439) sidste from (select kp.moeder() v) x)
  select kp.klokken(s) from m, generate_series(m.foerste, least(p_luk - m.l, m.sidste), m.trin) s
  where kp.moede_start(p_dato::text, kp.klokken(s)) >= now() + make_interval(mins => m.varsel) and kp.er_ledig(p_dato, s, m.l, p_uden, m.pause, m.samtidige) order by s $$;
-- p_dage: [{"d":"2027-01-04","a":600,"l":1050}, …]. Kun dage med mindst én ledig tid kommer med tilbage
create or replace function kp.ledige_dage(p_dage jsonb, p_uden uuid, p_laengde int) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('laengde', coalesce(p_laengde, (kp.moeder()->>'laengde')::int), 'dage', coalesce(jsonb_object_agg(d, t) filter (where t is not null), '{}'::jsonb))
  from (select x.d, (select jsonb_agg(l) from kp.ledige(x.d::date, x.a, x.l, p_uden, p_laengde) l) t from jsonb_to_recordset(p_dage) x(d text, a int, l int) limit 400) y $$;
create or replace function kp.laas_dag(p_dato date) returns void language sql set search_path = '' as $$ select pg_advisory_xact_lock(18870104, p_dato - '2000-01-01'::date) $$;

-- ------------------------------------------------------------------ kundens besøgskort: nøglen kan regnes ud igen på serveren, så den kan stå i senere mails
create or replace function kp.kort(p_id uuid) returns text language sql stable security definer set search_path = '' as $$
  select left(encode(extensions.hmac(p_id::text, kp.indstilling('kort_noegle') #>> '{}', 'sha256'), 'hex'), 48) $$;
create or replace function kp.kort_hash(p_kort text) returns text language sql immutable set search_path = '' as $$ select encode(sha256(convert_to(p_kort, 'UTF8')), 'hex') $$;
create or replace function public.srv_besoegskort(p_kort_hash text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('status', case when status in ('Gennemført','Udeblevet') then 'Bekræftet' else status end, 'dato', date, 'tid', time, 'varighed', coalesce(varighed, 60), 'formaal', purpose, 'emne', subject, 'maerke', brand, 'rolex', variant = 'rolex', 'en', details->>'lang' = 'en')
  from public.henvendelser where kort_hash = p_kort_hash and mode = 'Booking' and date::date + 1 >= kp.idag() $$;

-- ------------------------------------------------------------------ fælles kontrol af felter og oprettelse
create or replace function kp.booking_ny(p jsonb, p_aaben int, p_luk int, p_kilde text, p_status text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i uuid := gen_random_uuid(); d date; t text := replace(coalesce(p->>'time',''), '.', ':');
begin
  if length(trim(coalesce(p->>'name',''))) not between 1 and 200 then raise exception 'Skriv kundens navn'; end if;
  if (coalesce(p->>'email','') <> '' or p_kilde <> 'Personale') and (coalesce(p->>'email','') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(p->>'email') > 200) then raise exception 'Skriv en gyldig e-mailadresse, fx navn@mail.dk'; end if;
  if coalesce(p->>'email','') = '' and length(regexp_replace(coalesce(p->>'phone',''), '\D', '', 'g')) < 8 then raise exception 'Skriv en e-mailadresse eller et telefonnummer med mindst 8 cifre'; end if;
  if length(coalesce(p->>'message','')) > 4000 or length(coalesce(p->>'note','')) > 4000 then raise exception 'Teksten er for lang'; end if;
  if coalesce(p->>'date','') !~ '^\d{4}-\d{2}-\d{2}$' or kp.minut(t) is null then raise exception 'Vælg en dato og et tidspunkt'; end if;
  d := (p->>'date')::date;
  if d > kp.idag() + 400 then raise exception 'Datoen er for langt ude i fremtiden'; end if;
  -- Låsen gør, at to, der booker samme dag på samme tid, behandles efter hinanden. Den sidste får besked om, at tiden er optaget
  perform kp.laas_dag(d);
  if not exists (select 1 from kp.ledige(d, p_aaben, p_luk) l where l = t) then raise exception 'OPTAGET'; end if;
  insert into public.henvendelser (id, mode, name, email, phone, purpose, variant, date, time, varighed, subject, brand, message, note, details, status, bekraeftet, kilde, oprettet_af, ansvarlig, kort_hash)
  values (i, 'Booking', trim(p->>'name'), trim(coalesce(p->>'email','')), nullif(left(trim(p->>'phone'),40),''), kp.formaal_da(nullif(left(trim(p->>'purpose'),100),'')), nullif(left(p->>'variant',20),''), d::text, t, (kp.moeder()->>'laengde')::int,
    nullif(left(trim(p->>'subject'),200),''), nullif(left(trim(p->>'brand'),100),''), nullif(trim(p->>'message'),''), nullif(trim(p->>'note'),''), coalesce(p->'details','{}'::jsonb), p_status, case when p_status = 'Bekræftet' then now() end,
    p_kilde, case when p_kilde = 'Personale' then kp.mit_navn() end, nullif(p->>'ansvarlig','')::uuid, kp.kort_hash(kp.kort(i)));
  perform kp.historik('bookinger', i::text, null, 'oprettet', null, jsonb_build_object('dato', d, 'tid', t, 'status', p_status, 'kilde', p_kilde));
  return jsonb_build_object('id', i, 'kort', kp.kort(i));
end $$;

-- ------------------------------------------------------------------ kun for serveren
create or replace function public.srv_ledige(p_dage jsonb) returns jsonb language sql stable security definer set search_path = '' as $$ select kp.ledige_dage(p_dage, null, null) $$;
create or replace function public.srv_booking(p jsonb, p_aaben int, p_luk int) returns jsonb language sql security definer set search_path = '' as $$
  select kp.booking_ny(p - 'note' - 'ansvarlig', p_aaben, p_luk, case when p->>'variant' = 'rolex' then 'Rolex' else 'Butik' end, 'Ny') $$;
-- Det, der skal bruges til en mail. Interne noter er aldrig med
create or replace function public.srv_booking_mail(p_id uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('til', nullif(h.email,''), 'navn', h.name, 'dato', h.date, 'tid', h.time, 'varighed', coalesce(h.varighed, 60), 'status', h.status, 'formaal', h.purpose, 'maerke', h.brand, 'emne', h.subject, 'rolex', h.variant = 'rolex', 'kilde', h.kilde,
    'en', h.details->>'lang' = 'en', 'kort', case when h.kort_hash = kp.kort_hash(kp.kort(h.id)) then kp.kort(h.id) end, 'butik', kp.moeder()->>'butik_mail', 'kommer', kp.moede_start(h.date, h.time) > now())
  from public.henvendelser h where h.id = p_id and h.mode = 'Booking' $$;
-- Beskeder uden mødetid (kontakt, spørgsmål, brugte ure). Bookinger skal gennem srv_booking
create or replace function public.srv_indsend(p jsonb, p_kort_hash text) returns uuid language plpgsql security definer set search_path = '' as $$
declare i uuid;
begin
  if p->>'mode' is distinct from 'Besked' then raise exception 'Ugyldig type'; end if;
  if length(trim(coalesce(p->>'name',''))) not between 1 and 200 then raise exception 'Navn mangler'; end if;
  if coalesce(p->>'email','') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(p->>'email') > 200 then raise exception 'Ugyldig e-mail'; end if;
  if length(coalesce(p->>'message','')) > 4000 then raise exception 'Beskeden er for lang'; end if;
  insert into public.henvendelser (mode, name, email, phone, purpose, variant, date, time, subject, brand, message, details, status)
  values ('Besked', left(p->>'name',200), left(p->>'email',200), left(p->>'phone',40), left(p->>'purpose',100), left(p->>'variant',20), left(p->>'date',20), left(p->>'time',10),
    left(p->>'subject',200), left(p->>'brand',100), left(p->>'message',4000), coalesce(p->'details','{}'::jsonb), 'Ny') returning id into i;
  return i;
end $$;

-- ------------------------------------------------------------------ admin: medarbejdere, der kan få en booking
create or replace function kp.bruger_har(u uuid, o text, h text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.kp_brugerroller r join public.kp_profiler p using (user_id) where r.user_id = u and p.aktiv and (p.slutdato is null or p.slutdato >= kp.idag())
    and (r.rolle in ('ceo','digital_arkitekt') or coalesce((select b.tilladt from public.kp_bruger_rettigheder b where b.user_id = u and b.omraade = o and b.handling = h), exists (select 1 from public.kp_rolle_rettigheder x where x.rolle = r.rolle and x.omraade = o and x.handling = h)))) $$;
create or replace function kp.navn(u uuid) returns text language sql stable security definer set search_path = '' as $$ select coalesce(nullif(trim(fornavn || ' ' || efternavn), ''), email) from public.kp_profiler where user_id = u $$;
create or replace function kp.booking_hent(p_id uuid, p_handling text) returns public.henvendelser language plpgsql security definer set search_path = '' as $$
declare h public.henvendelser;
begin
  select * into h from public.henvendelser where id = p_id and mode = 'Booking' for update;
  perform kp.kraev(h.id is not null and kp.maa_booking(h.purpose, p_handling), 'Du har ikke adgang til denne booking');
  return h;
end $$;
create or replace function kp.kraev_version(h public.henvendelser, p_version int) returns void language plpgsql set search_path = '' as $$
begin if h.version is distinct from p_version then raise exception 'Bookingen er ændret af en anden, mens du havde den åben. Luk den, og åbn den igen for at se ændringen'; end if; end $$;
create or replace function kp.kraev_ansvarlig(p_ansvarlig uuid, p_purpose text) returns void language plpgsql stable security definer set search_path = '' as $$
begin if p_ansvarlig is not null and not kp.bruger_har(p_ansvarlig, kp.omraade('Booking', p_purpose), 'se') then raise exception 'Medarbejderen har ikke adgang til den slags bookinger. Vælg en anden'; end if; end $$;

-- ------------------------------------------------------------------ admin: lister
-- p: vis (periode), fra, til, status, formaal, maerke, ansvarlig, kilde, q, side. Telefon, e-mail, besked og noter er ikke med i listen
create or replace function public.adm_bookinger(p jsonb) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare fra text := nullif(p->>'fra',''); til text := nullif(p->>'til',''); s text := nullif(p->>'status',''); q text := lower(trim(coalesce(p->>'q',''))); cifre text := regexp_replace(coalesce(p->>'q',''), '\D', '', 'g');
  a text := nullif(p->>'ansvarlig',''); sd int := greatest(coalesce((p->>'side')::int, 1), 1); r jsonb; ned boolean := coalesce((p->>'nyeste')::boolean, false);
begin
  perform kp.kraev(kp.har('bookinger_salg','se') or kp.har('bookinger_service','se'), 'Du har ikke adgang til bookinger');
  with maa as (select h.* from public.henvendelser h where h.mode = 'Booking' and kp.maa_booking(h.purpose, 'se')),
  f as (select h.* from maa h where (fra is null or h.date >= fra) and (til is null or h.date <= til)
      and (case when s is null then h.status <> 'Aflyst' when s = 'alle' then true else h.status = s end)
      and (coalesce(p->>'formaal','') = '' or h.purpose = p->>'formaal') and (coalesce(p->>'maerke','') = '' or h.brand = p->>'maerke' or (p->>'maerke' = 'Rolex' and h.variant = 'rolex')) and (coalesce(p->>'kilde','') = '' or h.kilde = p->>'kilde')
      and (a is null or case when a = 'ingen' then h.ansvarlig is null else h.ansvarlig::text = a end)
      and (q = '' or position(q in lower(concat_ws(' ', h.name, h.email, h.subject, h.brand))) > 0 or (length(cifre) >= 4 and position(cifre in regexp_replace(coalesce(h.phone,''), '\D', '', 'g')) > 0))),
  s50 as (select * from f order by case when not ned then date end, case when not ned then time end, case when ned then date end desc, case when ned then time end desc, created_at limit case when coalesce((p->>'alt')::boolean, false) then 500 else 50 end offset (sd - 1) * 50)
  select jsonb_build_object('antal', (select count(*) from f), 'raekker', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'dato', x.date, 'tid', x.time, 'varighed', coalesce(x.varighed, 60), 'navn', x.name, 'formaal', x.purpose, 'maerke', coalesce(x.brand, case when x.variant = 'rolex' then 'Rolex' end), 'produkt', x.subject,
        'kilde', x.kilde, 'status', x.status, 'ansvarlig', kp.navn(x.ansvarlig), 'begyndt', kp.moede_start(x.date, x.time) <= now(),
        'spaerret', x.status in ('Ny','Bekræftet') and exists (select 1 from public.kp_spaerringer sp where sp.dato::text = x.date and sp.fra < kp.minut(x.time) + coalesce(x.varighed, 60) and kp.minut(x.time) < sp.til))
        order by case when not ned then x.date end, case when not ned then x.time end, case when ned then x.date end desc, case when ned then x.time end desc, x.created_at), '[]') from s50 x),
    'formaal', (select coalesce(jsonb_agg(distinct purpose), '[]') from maa where purpose is not null),
    'maerker', (select coalesce(jsonb_agg(distinct b), '[]') from (select coalesce(brand, case when variant = 'rolex' then 'Rolex' end) b from maa) y where b is not null))
  into r;
  return r || jsonb_build_object('moeder', kp.moeder() - 'butik_mail', 'maaIndstille', kp.har('aabningstider','rediger'), 'harButikMail', kp.moeder()->>'butik_mail' is not null,
    'spaerringer', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'dato', dato, 'fra', kp.klokken(sp.fra), 'til', kp.klokken(sp.til), 'grund', grund) order by dato, sp.fra), '[]') from public.kp_spaerringer sp where sp.dato >= coalesce(nullif(p->>'fra','')::date, kp.idag()) and sp.dato <= coalesce(nullif(p->>'til','')::date, kp.idag() + 400)),
    'medarbejdere', (select coalesce(jsonb_agg(jsonb_build_object('id', user_id, 'navn', kp.navn(user_id), 'salg', kp.bruger_har(user_id, 'bookinger_salg', 'se'), 'service', kp.bruger_har(user_id, 'bookinger_service', 'se')) order by kp.navn(user_id)), '[]')
      from public.kp_profiler where kp.bruger_har(user_id, 'bookinger_salg', 'se') or kp.bruger_har(user_id, 'bookinger_service', 'se')));
end $$;

-- Én booking med kontaktoplysninger. Det logges, hvem der har set den (højst én gang pr. 10 minutter)
create or replace function public.adm_booking(p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare h public.henvendelser := kp.booking_hent(p_id, 'se'); o text := kp.omraade('Booking', h.purpose);
begin
  if not exists (select 1 from public.kp_log l where l.bruger_id = (kp.jwt()->>'sub')::uuid and l.handling = 'booking set' and l.detaljer->>'id' = left(p_id::text, 8) and l.tid > now() - interval '10 minutes') then
    perform kp.skriv('booking set', o, jsonb_build_object('id', left(p_id::text, 8)));
  end if;
  return jsonb_build_object('id', h.id, 'dato', h.date, 'tid', h.time, 'varighed', coalesce(h.varighed, 60), 'navn', h.name, 'email', nullif(h.email,''), 'telefon', h.phone, 'formaal', h.purpose, 'maerke', coalesce(h.brand, case when h.variant = 'rolex' then 'Rolex' end), 'produkt', h.subject,
    'besked', h.message, 'note', h.note, 'kilde', h.kilde, 'oprettet_af', h.oprettet_af, 'oprettet', h.created_at, 'status', h.status, 'ansvarlig', h.ansvarlig, 'ansvarlignavn', kp.navn(h.ansvarlig), 'version', h.version, 'engelsk', h.details->>'lang' = 'en', 'omraade', o,
    'begyndt', kp.moede_start(h.date, h.time) <= now(), 'kort', case when h.kort_hash = kp.kort_hash(kp.kort(h.id)) and h.date::date + 1 >= kp.idag() then kp.kort(h.id) end,
    'spaerret', h.status in ('Ny','Bekræftet') and exists (select 1 from public.kp_spaerringer s where s.dato::text = h.date and s.fra < kp.minut(h.time) + coalesce(h.varighed, 60) and kp.minut(h.time) < s.til),
    'mails', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'tid', m.tid, 'type', m.type, 'til', m.til, 'status', m.status) order by m.id desc), '[]') from public.kp_mails m where m.henvendelse = h.id),
    'historik', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'tid', x.tid, 'bruger', x.bruger, 'handling', x.handling, 'foer', x.foer, 'efter', x.efter) order by x.id desc), '[]') from public.kp_historik x where x.omraade = 'bookinger' and x.emne = h.id::text));
end $$;
create or replace function public.adm_ledige(p_dage jsonb, p_id uuid default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform kp.kraev(kp.har('bookinger_salg','se') or kp.har('bookinger_service','se'), 'Du har ikke adgang til bookinger');
  return kp.ledige_dage(p_dage, p_id, (select varighed from public.henvendelser where id = p_id));
end $$;

-- ------------------------------------------------------------------ admin: handlinger
create or replace function public.adm_booking_status(p_id uuid, p_status text, p_version int) returns void language plpgsql security definer set search_path = '' as $$
declare h public.henvendelser := kp.booking_hent(p_id, 'rediger'); start timestamptz := kp.moede_start(h.date, h.time); m jsonb := kp.moeder();
begin
  perform kp.kraev_version(h, p_version);
  if p_status is null or p_status not in ('Bekræftet','Gennemført','Aflyst','Udeblevet') then raise exception 'Ukendt status'; end if;
  if p_status = h.status then return; end if;
  if p_status in ('Gennemført','Udeblevet') and start > now() then raise exception 'Bookingen kan først markeres som %, når mødet er begyndt', lower(p_status); end if;
  if p_status in ('Gennemført','Udeblevet') and h.status = 'Aflyst' then raise exception 'Bookingen er aflyst'; end if;
  if p_status = 'Aflyst' and h.status not in ('Ny','Bekræftet') then raise exception 'Mødet er allerede markeret som %', lower(h.status); end if;
  if p_status = 'Bekræftet' and h.status = 'Aflyst' then
    -- En aflyst tid kan være givet til en anden i mellemtiden
    perform kp.laas_dag(h.date::date);
    if start < now() then raise exception 'Mødets tid er gået. Opret en ny booking'; end if;
    if not kp.er_ledig(h.date::date, kp.minut(h.time), coalesce(h.varighed, 60), h.id, (m->>'pause')::int, (m->>'samtidige')::int) then raise exception 'Tiden er optaget af en anden booking. Opret en ny booking på en ledig tid'; end if;
  end if;
  update public.henvendelser set status = p_status, bekraeftet = case when p_status = 'Bekræftet' then coalesce(bekraeftet, now()) else bekraeftet end, opdateret = now(), version = version + 1 where id = p_id;
  perform kp.historik('bookinger', p_id::text, null, 'status', jsonb_build_object('status', h.status), jsonb_build_object('status', p_status));
  perform kp.skriv('booking ændret', kp.omraade('Booking', h.purpose), jsonb_build_object('id', left(p_id::text, 8), 'status', p_status));
end $$;
create or replace function public.adm_booking_flyt(p_id uuid, p_dato text, p_tid text, p_aaben int, p_luk int, p_version int) returns void language plpgsql security definer set search_path = '' as $$
declare h public.henvendelser := kp.booking_hent(p_id, 'rediger'); t text := replace(coalesce(p_tid,''), '.', ':');
begin
  perform kp.kraev_version(h, p_version);
  if h.status not in ('Ny','Bekræftet') then raise exception 'Kun nye og bekræftede bookinger kan flyttes'; end if;
  if coalesce(p_dato,'') !~ '^\d{4}-\d{2}-\d{2}$' or kp.minut(t) is null then raise exception 'Vælg en dato og et tidspunkt'; end if;
  if p_dato = h.date and t = h.time then raise exception 'Bookingen ligger allerede på den tid'; end if;
  perform kp.laas_dag(p_dato::date);
  if not exists (select 1 from kp.ledige(p_dato::date, p_aaben, p_luk, p_id, h.varighed) l where l = t) then raise exception 'Tiden er lige blevet optaget eller kan ikke længere bookes. Vælg en anden'; end if;
  update public.henvendelser set date = p_dato, time = t, opdateret = now(), version = version + 1 where id = p_id;
  perform kp.historik('bookinger', p_id::text, null, 'flyttet', jsonb_build_object('dato', h.date, 'tid', h.time), jsonb_build_object('dato', p_dato, 'tid', t));
  perform kp.skriv('booking flyttet', kp.omraade('Booking', h.purpose), jsonb_build_object('id', left(p_id::text, 8), 'fra', h.date || ' ' || h.time, 'til', p_dato || ' ' || t));
end $$;
create or replace function public.adm_booking_gem(p_id uuid, p_ansvarlig uuid, p_note text, p_version int) returns void language plpgsql security definer set search_path = '' as $$
declare h public.henvendelser := kp.booking_hent(p_id, 'rediger'); n text := nullif(trim(left(coalesce(p_note,''), 4000)), '');
begin
  perform kp.kraev_version(h, p_version);
  if p_ansvarlig is distinct from h.ansvarlig then
    perform kp.kraev_ansvarlig(p_ansvarlig, h.purpose);
    perform kp.historik('bookinger', p_id::text, null, 'ansvarlig', jsonb_build_object('ansvarlig', kp.navn(h.ansvarlig)), jsonb_build_object('ansvarlig', kp.navn(p_ansvarlig)));
  end if;
  -- Notens tekst gemmes ikke i historikken, for den kan handle om kunden, og historikken kan ikke slettes
  if n is distinct from h.note then perform kp.historik('bookinger', p_id::text, null, 'note', null, null); end if;
  if p_ansvarlig is distinct from h.ansvarlig or n is distinct from h.note then
    update public.henvendelser set ansvarlig = p_ansvarlig, note = n, opdateret = now(), version = version + 1 where id = p_id;
    perform kp.skriv('booking ændret', kp.omraade('Booking', h.purpose), jsonb_build_object('id', left(p_id::text, 8)));
  end if;
end $$;
create or replace function public.adm_booking_opret(p jsonb, p_aaben int, p_luk int) returns uuid language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  if nullif(trim(p->>'purpose'),'') is null then raise exception 'Vælg et formål'; end if;
  perform kp.kraev(kp.maa_booking(p->>'purpose', 'opret'), 'Du har ikke adgang til at oprette den slags bookinger');
  perform kp.kraev_ansvarlig(nullif(p->>'ansvarlig','')::uuid, p->>'purpose');
  begin r := kp.booking_ny(p, p_aaben, p_luk, 'Personale', 'Bekræftet');
  exception when raise_exception then if sqlerrm = 'OPTAGET' then raise exception 'Tiden er lige blevet optaget eller kan ikke længere bookes. Vælg en anden'; else raise; end if; end;
  perform kp.skriv('booking oprettet', kp.omraade('Booking', p->>'purpose'), jsonb_build_object('id', left(r->>'id', 8)));
  return (r->>'id')::uuid;
end $$;

-- ------------------------------------------------------------------ admin: mødetider og spærringer (CEO, Digital Arkitekt og Butikschef)
create or replace function public.adm_moeder() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin perform kp.kraev(kp.har('aabningstider','rediger'), 'Du har ikke adgang til mødetider'); return kp.moeder(); end $$;
create or replace function public.adm_moeder_gem(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare f jsonb := kp.moeder(); n jsonb; l int := (p->>'laengde')::int; pa int := (p->>'pause')::int; s int := (p->>'samtidige')::int; v int := (p->>'varsel')::int; a text := nullif(p->>'foerste',''); b text := nullif(p->>'sidste',''); e text := lower(nullif(trim(p->>'butik_mail'),''));
begin
  perform kp.kraev(kp.har('aabningstider','rediger'), 'Du har ikke adgang til at ændre mødetider');
  if l is null or l not between 15 and 240 or l % 5 <> 0 then raise exception 'Mødelængden skal være mellem 15 minutter og 4 timer og gå op i 5'; end if;
  if pa is null or pa not between 0 and 120 or pa % 5 <> 0 then raise exception 'Pausen skal være mellem 0 og 120 minutter og gå op i 5'; end if;
  if s is null or s not between 1 and 20 then raise exception 'Antal samtidige møder skal være mellem 1 og 20'; end if;
  if v is null or v not between 0 and 20160 then raise exception 'Varslet skal være mellem 0 timer og 14 dage'; end if;
  if (a is not null and kp.minut(a) is null) or (b is not null and kp.minut(b) is null) then raise exception 'Ugyldigt tidspunkt'; end if;
  if kp.minut(a) > kp.minut(b) then raise exception 'Første mødetid skal ligge før den sidste'; end if;
  if e is not null and (e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(e) > 200) then raise exception 'Skriv en gyldig e-mailadresse, fx navn@mail.dk'; end if;
  n := jsonb_build_object('laengde', l, 'pause', pa, 'samtidige', s, 'varsel', v, 'foerste', a, 'sidste', b, 'butik_mail', e);
  if n = f then return; end if;
  perform kp.saet('moeder', n);
  perform kp.historik('moeder', 'moeder', 'Mødetider', 'rettet', f, n);
  perform kp.skriv('mødetider ændret', 'aabningstider');
end $$;
-- Bookinger i tidsrummet aflyses aldrig. Første kald fortæller, hvor mange der er, og intet gemmes, før brugeren vælger at fortsætte
create or replace function public.adm_spaer(p_dato text, p_fra text, p_til text, p_grund text, p_alligevel boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a int := kp.minut(p_fra); b int := kp.minut(p_til); r jsonb;
begin
  perform kp.kraev(kp.har('aabningstider','rediger'), 'Du har ikke adgang til at spærre tider');
  if coalesce(p_dato,'') !~ '^\d{4}-\d{2}-\d{2}$' or a is null or b is null then raise exception 'Vælg en dato og et tidsrum'; end if;
  if b <= a then raise exception 'Sluttidspunktet skal ligge efter starttidspunktet'; end if;
  if p_dato::date < kp.idag() then raise exception 'Datoen er gået'; end if;
  perform kp.laas_dag(p_dato::date);
  select coalesce(jsonb_agg(jsonb_build_object('tid', h.time, 'navn', case when kp.maa_booking(h.purpose, 'se') then h.name end) order by h.time), '[]') into r from public.henvendelser h
    where h.mode = 'Booking' and h.date = p_dato and h.status in ('Ny','Bekræftet') and kp.minut(h.time) < b and a < kp.minut(h.time) + coalesce(h.varighed, 60);
  if jsonb_array_length(r) > 0 and not coalesce(p_alligevel, false) then return jsonb_build_object('gemt', false, 'bookinger', r); end if;
  insert into public.kp_spaerringer (dato, fra, til, grund, af) values (p_dato::date, a, b, left(trim(coalesce(p_grund,'')), 200), kp.mit_navn());
  perform kp.historik('moeder', 'spaerring', p_dato, 'spærret', null, jsonb_build_object('dato', p_dato, 'fra', p_fra, 'til', p_til, 'grund', left(trim(coalesce(p_grund,'')), 200)));
  perform kp.skriv('tidsrum spærret', 'aabningstider', jsonb_build_object('dato', p_dato, 'fra', p_fra, 'til', p_til, 'bookinger', jsonb_array_length(r)));
  return jsonb_build_object('gemt', true, 'bookinger', r);
end $$;
create or replace function public.adm_spaer_fjern(p_id bigint) returns void language plpgsql security definer set search_path = '' as $$
declare s public.kp_spaerringer;
begin
  perform kp.kraev(kp.har('aabningstider','rediger'), 'Du har ikke adgang til at spærre tider');
  delete from public.kp_spaerringer where id = p_id returning * into s;
  if s.id is null then return; end if;
  perform kp.historik('moeder', 'spaerring', s.dato::text, 'spærring fjernet', jsonb_build_object('dato', s.dato, 'fra', kp.klokken(s.fra), 'til', kp.klokken(s.til), 'grund', s.grund), null);
  perform kp.skriv('spærring fjernet', 'aabningstider', jsonb_build_object('dato', s.dato, 'fra', kp.klokken(s.fra), 'til', kp.klokken(s.til)));
end $$;

-- ------------------------------------------------------------------ anonyme tal til roller med statistik. Aldrig navne eller tidspunkter
create or replace function public.adm_statistik() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform kp.kraev(kp.har('statistik','se'), 'Du har ikke adgang til statistik');
  return jsonb_build_object(
    'maaneder', (select jsonb_agg(jsonb_build_object('maaned', to_char(m, 'YYYY-MM'), 'modtaget', (select count(*) from public.henvendelser h where h.mode = 'Booking' and date_trunc('month', h.created_at at time zone 'Europe/Copenhagen') = m),
        'gennemfoert', (select count(*) from public.henvendelser h where h.mode = 'Booking' and left(h.date, 7) = to_char(m, 'YYYY-MM') and h.status = 'Gennemført'), 'aflyst', (select count(*) from public.henvendelser h where h.mode = 'Booking' and left(h.date, 7) = to_char(m, 'YYYY-MM') and h.status = 'Aflyst'),
        'udeblevet', (select count(*) from public.henvendelser h where h.mode = 'Booking' and left(h.date, 7) = to_char(m, 'YYYY-MM') and h.status = 'Udeblevet')) order by m desc) from generate_series(date_trunc('month', kp.idag()::timestamp) - interval '5 months', date_trunc('month', kp.idag()::timestamp), interval '1 month') m),
    'kilder', (select coalesce(jsonb_agg(jsonb_build_object('navn', k, 'antal', n) order by n desc, k), '[]') from (select kilde k, count(*) n from public.henvendelser where mode = 'Booking' and created_at > now() - interval '90 days' and kilde is not null group by 1) x),
    'formaal', (select coalesce(jsonb_agg(jsonb_build_object('navn', k, 'antal', n) order by n desc, k), '[]') from (select coalesce(purpose, 'Uden formål') k, count(*) n from public.henvendelser where mode = 'Booking' and created_at > now() - interval '90 days' group by 1) x));
end $$;

-- ------------------------------------------------------------------ det, der før læste direkte i tabellen
create or replace function public.adm_beskeder() returns setof jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform kp.kraev(kp.har('henvendelser_salg','se') or kp.har('henvendelser_service','se'), 'Du har ikke adgang til henvendelser');
  return query select jsonb_build_object('id', h.id, 'created_at', h.created_at, 'mode', h.mode, 'name', h.name, 'email', h.email, 'phone', h.phone, 'purpose', h.purpose, 'variant', h.variant, 'subject', h.subject, 'brand', h.brand, 'message', h.message, 'status', h.status, 'note', h.note)
    from public.henvendelser h where h.mode <> 'Booking' and kp.har(kp.omraade(h.mode, h.purpose), 'se') order by h.created_at desc limit 300;
end $$;
create or replace function public.adm_henvendelse_opdater(p_id uuid, p_status text, p_date text default null, p_time text default null, p_note text default null) returns void language plpgsql security definer set search_path = '' as $$
declare h public.henvendelser;
begin
  select * into h from public.henvendelser where id = p_id and mode <> 'Booking' for update;
  perform kp.kraev(h.id is not null and kp.har(kp.omraade(h.mode, h.purpose), 'rediger'), 'Du har ikke adgang til at ændre denne henvendelse');
  if p_status is not null and p_status not in ('Ny','I gang','Afsluttet') then raise exception 'Ukendt status'; end if;
  update public.henvendelser set status = coalesce(p_status, status), note = coalesce(left(p_note, 4000), note), opdateret = now(), version = version + 1 where id = p_id;
  perform kp.skriv('henvendelse opdateret', kp.omraade(h.mode, h.purpose), jsonb_build_object('id', left(p_id::text,8), 'status', p_status));
end $$;
create or replace function public.adm_henvendelse_slet(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare h public.henvendelser;
begin
  select * into h from public.henvendelser where id = p_id;
  perform kp.kraev(h.id is not null and kp.har(kp.omraade(h.mode, h.purpose), 'slet'), 'Du har ikke adgang til at slette');
  perform kp.kraev_frisk();
  delete from public.henvendelser where id = p_id;
  update public.kp_mails set til = '(slettet)' where henvendelse = p_id;
  perform kp.skriv(case when h.mode = 'Booking' then 'booking slettet' else 'henvendelse slettet' end, kp.omraade(h.mode, h.purpose), jsonb_build_object('id', left(p_id::text,8)));
end $$;
create or replace function public.adm_eksport(p_mode text) returns setof jsonb language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform kp.kraev(kp.har(kp.omraade(p_mode, ''), 'eksporter') or kp.har(kp.omraade(p_mode, 'service'), 'eksporter'), 'Du har ikke adgang til at eksportere kundedata');
  perform kp.kraev_frisk();
  select count(*) into n from public.henvendelser x where (x.mode = 'Booking') = (p_mode = 'Booking') and kp.har(kp.omraade(x.mode, x.purpose), 'eksporter');
  perform kp.skriv('kundedata eksporteret', 'eksport', jsonb_build_object('type', p_mode, 'antal', n));
  return query select (to_jsonb(x) - 'kort_hash' - 'details') || jsonb_build_object('ansvarlig', kp.navn(x.ansvarlig)) from public.henvendelser x where (x.mode = 'Booking') = (p_mode = 'Booking') and kp.har(kp.omraade(x.mode, x.purpose), 'eksporter') order by x.created_at desc;
end $$;
create or replace function public.adm_overblik() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare i text := kp.idag()::text; uge text := (kp.idag() + 7)::text;
  bk boolean := kp.har('bookinger_salg','se') or kp.har('bookinger_service','se');
  he boolean := kp.har('henvendelser_salg','se') or kp.har('henvendelser_service','se');
begin
  if kp.rolle() is null then raise exception 'Du har ikke adgang' using errcode = '42501'; end if;
  return jsonb_build_object(
    'bookinger', case when bk then (select jsonb_build_object(
        'idag', count(*) filter (where h.date = i and h.status <> 'Aflyst'),
        'uge', count(*) filter (where h.date > i and h.date <= uge and h.status <> 'Aflyst'),
        'nye', count(*) filter (where h.status = 'Ny')) from public.henvendelser h where h.mode = 'Booking' and kp.maa_booking(h.purpose, 'se')) end,
    'henvendelser', case when he then (select jsonb_build_object('nye', count(*)) from public.henvendelser h where h.mode <> 'Booking' and h.status = 'Ny' and kp.har(kp.omraade(h.mode, h.purpose), 'se')) end,
    'idag', case when bk then (select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'tid', h.time, 'fornavn', split_part(trim(h.name), ' ', 1), 'formaal', h.purpose, 'status', h.status)
        order by h.time, h.created_at), '[]'::jsonb) from public.henvendelser h where h.mode = 'Booking' and h.date = i and h.status <> 'Aflyst' and kp.maa_booking(h.purpose, 'se')) end,
    'produkter', case when kp.har('produkter','se') then public.adm_produkt_tal() end,
    'fejl', case when kp.fuld() then (select count(*) from public.kp_fejl f where f.tid > now() - interval '24 hours') end);
end $$;

-- ------------------------------------------------------------------ hvem må kalde hvad
do $$ declare f record; begin
  for f in select p.oid::regprocedure sig, p.proname, n.nspname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where (n.nspname = 'public' and (p.proname like 'adm\_%' or p.proname like 'srv\_%')) or (n.nspname = 'kp' and p.proname in ('minut','klokken','moede_start','formaal_da','moeder','maa_booking','er_ledig','ledige','ledige_dage','laas_dag','kort','kort_hash','booking_ny','bruger_har','navn','booking_hent','kraev_version','kraev_ansvarlig')) loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname like 'adm\_%' then execute format('grant execute on function %s to authenticated', f.sig);
    elsif f.proname like 'srv\_%' then execute format('grant execute on function %s to service_role', f.sig); end if;
  end loop; end $$;
notify pgrst, 'reload schema';
