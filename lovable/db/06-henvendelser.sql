-- ADMIN TRIN 5: HENVENDELSER. Alle formularer uden mødetid samles i én indbakke med typer, ansvarlig, spam, kvittering og ønsker om brugte ure.
-- Kræver 01 til 05 (05 bruger kp.besked_hent og kp.henvendelse_booket herfra). Kan køres igen uden at ændre data.
-- Formularerne gemte allerede i public.henvendelser. Rækkerne bliver, hvor de er, og får en type.

-- ------------------------------------------------------------------ typer og dansk ordlyd, så personalet kan filtrere, uanset hvilket sprog kunden skrev på
create or replace function kp.emne_da(t text) returns text language sql immutable set search_path = '' as $$
  select case t when 'Watches' then 'Ure' when 'Jewellery' then 'Smykker' when 'Service and repair' then 'Service og reparation' when 'Something else' then 'Andet' when 'Pre-owned watch' then 'Brugte ure' else t end $$;
create or replace function kp.budget_da(t text) returns text language sql immutable set search_path = '' as $$
  select case t when 'Under DKK 25,000' then 'Under 25.000 kr.' when 'DKK 25,000–50,000' then '25.000–50.000 kr.' when 'DKK 50,000–100,000' then '50.000–100.000 kr.' when 'DKK 100,000–200,000' then '100.000–200.000 kr.' when 'Over DKK 200,000' then 'Over 200.000 kr.' when 'Not sure yet' then 'Ved ikke endnu' else t end $$;
create or replace function kp.type_af(p_variant text, p_purpose text, p_subject text) returns text language sql immutable set search_path = '' as $$
  select case when p_variant = 'rolex' then 'Rolex' when kp.emne_da(p_purpose) = 'Brugte ure' then 'Brugt ur' when kp.omraade('Besked', p_purpose) = 'henvendelser_service' then 'Service'
    when nullif(trim(p_subject),'') is not null then 'Produktforespørgsel' else 'Kontakt' end $$;

alter table public.henvendelser add column if not exists type text;
alter table public.henvendelser add column if not exists laest timestamptz;
alter table public.henvendelser add column if not exists booking uuid references public.henvendelser(id) on delete set null;
create index if not exists henvendelser_booking on public.henvendelser (booking) where booking is not null;
do $$ declare foer int; r jsonb; begin
  if exists (select 1 from public.kp_indstillinger where noegle = 'henvendelser_samlet') then return; end if;
  select count(*) into foer from public.henvendelser where mode <> 'Booking';
  update public.henvendelser set mode = 'Besked', type = kp.type_af(variant, purpose, subject), purpose = kp.emne_da(purpose), status = case status when 'Afsluttet' then 'Lukket' else status end,
    details = case when details ? 'budget' then details || jsonb_build_object('budget', kp.budget_da(details->>'budget')) else details end where mode <> 'Booking';
  select jsonb_build_object('foer', foer, 'efter', (select count(*) from public.henvendelser where mode = 'Besked'), 'typer', coalesce(jsonb_object_agg(type, n), '{}'::jsonb), 'tid', now()) into r from (select type, count(*) n from public.henvendelser where mode = 'Besked' group by 1) x;
  if (r->>'efter')::int <> foer then raise exception 'Antallet af henvendelser passer ikke'; end if;
  insert into public.kp_indstillinger (noegle, vaerdi) values ('henvendelser_samlet', r);
end $$;
alter table public.henvendelser drop constraint if exists henvendelser_besked_ok;
alter table public.henvendelser add constraint henvendelser_besked_ok check (mode = 'Booking' or (mode = 'Besked' and type in ('Kontakt','Produktforespørgsel','Brugt ur','Service','Rolex') and status in ('Ny','I gang','Venter på kunden','Besvaret','Lukket','Spam')));

-- ------------------------------------------------------------------ kun for serveren
-- Tydelig spam gemmes med status Spam, så en ægte kunde aldrig går tabt, men den vises ikke i listen, og der sendes ingen mails
create or replace function kp.er_spam(p_tekst text) returns boolean language sql immutable set search_path = '' as $$
  select (select count(*) from regexp_matches(p_tekst, 'https?://|www\.', 'gi')) >= 3 or p_tekst ~* '(<a\s+href|\[url[=\]])'
    or (p_tekst ~* '(https?://|www\.)' and p_tekst ~* '(viagra|cialis|casino|backlink|\mseo\M|bitcoin|crypto|forex|payday|loan offer|telegram|whatsapp|porn|escort)') $$;
drop function if exists public.srv_indsend(jsonb, text);
create or replace function public.srv_besked(p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i uuid; d jsonb := coalesce(p->'details','{}'::jsonb); s boolean;
begin
  if length(trim(coalesce(p->>'name',''))) not between 1 and 200 then raise exception 'Navn mangler'; end if;
  if coalesce(p->>'email','') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(p->>'email') > 200 then raise exception 'Ugyldig e-mail'; end if;
  if length(coalesce(p->>'message','')) > 4000 then raise exception 'Beskeden er for lang'; end if;
  s := kp.er_spam(concat_ws(' ', p->>'name', p->>'subject', p->>'message'));
  if d ? 'budget' then d := d || jsonb_build_object('budget', kp.budget_da(d->>'budget')); end if;
  insert into public.henvendelser (mode, type, name, email, phone, purpose, variant, subject, brand, message, details, status)
  values ('Besked', kp.type_af(p->>'variant', p->>'purpose', p->>'subject'), trim(p->>'name'), trim(p->>'email'), nullif(left(trim(p->>'phone'),40),''), kp.emne_da(nullif(left(trim(p->>'purpose'),100),'')), nullif(left(p->>'variant',20),''),
    nullif(left(trim(p->>'subject'),200),''), nullif(left(trim(p->>'brand'),100),''), nullif(p->>'message',''), d, case when s then 'Spam' else 'Ny' end) returning id into i;
  return jsonb_build_object('id', i, 'spam', s);
end $$;
create or replace function public.srv_besked_mail(p_id uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('til', email, 'navn', name, 'type', type, 'en', details->>'lang' = 'en', 'modtaget', created_at, 'butik', kp.moeder()->>'butik_mail') from public.henvendelser where id = p_id and mode = 'Besked' and status <> 'Spam' $$;

-- ------------------------------------------------------------------ admin
create or replace function kp.besked_hent(p_id uuid, p_handling text) returns public.henvendelser language plpgsql security definer set search_path = '' as $$
declare h public.henvendelser;
begin
  select * into h from public.henvendelser where id = p_id and mode = 'Besked' for update;
  perform kp.kraev(h.id is not null and kp.har(kp.omraade(h.mode, h.purpose), p_handling), 'Du har ikke adgang til denne henvendelse');
  return h;
end $$;
-- Lister har aldrig e-mail, telefon, besked eller noter med
create or replace function public.adm_henvendelser(p jsonb) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := nullif(kp.jwt()->>'sub','')::uuid; s text := nullif(p->>'status',''); a text := nullif(p->>'ansvarlig',''); q text := lower(trim(coalesce(p->>'q',''))); cifre text := regexp_replace(coalesce(p->>'q',''), '\D', '', 'g'); sd int := greatest(coalesce((p->>'side')::int, 1), 1); r jsonb;
begin
  perform kp.kraev(kp.har('henvendelser_salg','se') or kp.har('henvendelser_service','se'), 'Du har ikke adgang til henvendelser');
  with maa as (select h.*, h.status in ('Ny','I gang') and h.created_at < now() - interval '24 hours' gammel from public.henvendelser h where h.mode = 'Besked' and kp.har(kp.omraade(h.mode, h.purpose), 'se')),
  f as (select h.* from maa h where (case when s is null then h.status <> 'Spam' when s = 'gamle' then h.gammel else h.status = s end)
      and (coalesce(p->>'type','') = '' or h.type = p->>'type') and (a is null or case a when 'ingen' then h.ansvarlig is null when 'mig' then h.ansvarlig = u and (s is not null or h.status <> 'Lukket') else h.ansvarlig::text = a end)
      and (nullif(p->>'fra','') is null or (h.created_at at time zone 'Europe/Copenhagen')::date >= (p->>'fra')::date) and (nullif(p->>'til','') is null or (h.created_at at time zone 'Europe/Copenhagen')::date <= (p->>'til')::date)
      and (q = '' or position(q in lower(concat_ws(' ', h.name, h.email, h.subject, h.brand))) > 0 or (length(cifre) >= 4 and position(cifre in regexp_replace(coalesce(h.phone,''), '\D', '', 'g')) > 0)))
  select jsonb_build_object('antal', (select count(*) from f), 'raekker', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'modtaget', x.created_at, 'navn', x.name, 'type', x.type, 'emne', x.purpose, 'produkt', x.subject, 'maerke', x.brand, 'status', x.status, 'ansvarlig', kp.navn(x.ansvarlig), 'ny', x.status = 'Ny' or (x.laest is null and x.status <> 'Spam'), 'gammel', x.gammel)
        order by (x.status = 'Ny' or (x.laest is null and x.status <> 'Spam')) desc, x.created_at desc), '[]') from (select * from f order by (status = 'Ny' or (laest is null and status <> 'Spam')) desc, created_at desc limit 50 offset (sd - 1) * 50) x),
    'tal', (select jsonb_build_object('alle', count(*) filter (where status <> 'Spam'), 'nye', count(*) filter (where status = 'Ny'), 'mine', count(*) filter (where ansvarlig = u and status not in ('Spam','Lukket')), 'gamle', count(*) filter (where gammel), 'spam', count(*) filter (where status = 'Spam')) from maa)) into r;
  return r || jsonb_build_object('harButikMail', kp.moeder()->>'butik_mail' is not null, 'maaIndstille', kp.har('aabningstider','rediger'), 'brugte', kp.rolle() in ('ceo','digital_arkitekt','butikschef'), 'medarbejdere', kp.henv_medarbejdere(),
    'bookere', case when kp.har('bookinger_salg','opret') or kp.har('bookinger_service','opret') then kp.book_medarbejdere() end);
end $$;
create or replace function kp.henv_medarbejdere() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', user_id, 'navn', kp.navn(user_id), 'salg', kp.bruger_har(user_id, 'henvendelser_salg', 'se'), 'service', kp.bruger_har(user_id, 'henvendelser_service', 'se')) order by kp.navn(user_id)), '[]')
  from public.kp_profiler where kp.bruger_har(user_id, 'henvendelser_salg', 'se') or kp.bruger_har(user_id, 'henvendelser_service', 'se') $$;
create or replace function kp.book_medarbejdere() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', user_id, 'navn', kp.navn(user_id), 'salg', kp.bruger_har(user_id, 'bookinger_salg', 'se'), 'service', kp.bruger_har(user_id, 'bookinger_service', 'se')) order by kp.navn(user_id)), '[]')
  from public.kp_profiler where kp.bruger_har(user_id, 'bookinger_salg', 'se') or kp.bruger_har(user_id, 'bookinger_service', 'se') $$;
create or replace function public.adm_henvendelse(p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare h public.henvendelser := kp.besked_hent(p_id, 'se'); o text := kp.omraade(h.mode, h.purpose);
begin
  if not exists (select 1 from public.kp_log l where l.bruger_id = (kp.jwt()->>'sub')::uuid and l.handling = 'henvendelse set' and l.detaljer->>'id' = left(p_id::text, 8) and l.tid > now() - interval '10 minutes') then
    perform kp.skriv('henvendelse set', o, jsonb_build_object('id', left(p_id::text, 8)));
  end if;
  if h.laest is null then update public.henvendelser set laest = now() where id = p_id; end if;
  return jsonb_build_object('id', h.id, 'modtaget', h.created_at, 'navn', h.name, 'email', h.email, 'telefon', h.phone, 'type', h.type, 'emne', h.purpose, 'produkt', h.subject, 'maerke', h.brand, 'budget', h.details->>'budget', 'besked', h.message, 'note', h.note, 'status', h.status,
    'ansvarlig', h.ansvarlig, 'version', h.version, 'engelsk', h.details->>'lang' = 'en', 'omraade', o, 'booking', case when exists (select 1 from public.henvendelser b where b.id = h.booking and kp.maa_booking(b.purpose, 'se')) then h.booking end,
    'vare', (select jsonb_build_object('nr', p.nr, 'navn', p.navn) from public.kp_produkter p where length(p.ref) >= 3 and position(lower(p.ref) in lower(h.subject)) > 0 order by length(p.ref) desc limit 1),
    'mails', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'tid', m.tid, 'type', m.type, 'til', m.til, 'status', m.status) order by m.id desc), '[]') from public.kp_mails m where m.henvendelse = h.id),
    'historik', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'tid', x.tid, 'bruger', x.bruger, 'handling', x.handling, 'foer', x.foer, 'efter', x.efter) order by x.id desc), '[]') from public.kp_historik x where x.omraade = 'henvendelser' and x.emne = h.id::text));
end $$;
drop function if exists public.adm_henvendelse_opdater(uuid, text, text, text, text);
drop function if exists public.adm_beskeder();
create or replace function public.adm_henvendelse_gem(p_id uuid, p_status text, p_ansvarlig uuid, p_note text, p_version int) returns void language plpgsql security definer set search_path = '' as $$
declare h public.henvendelser := kp.besked_hent(p_id, 'rediger'); n text := nullif(trim(left(coalesce(p_note,''), 4000)), '');
begin
  if h.version is distinct from p_version then raise exception 'Henvendelsen er ændret af en anden, mens du havde den åben. Luk den, og åbn den igen for at se ændringen'; end if;
  if p_status is null or p_status not in ('Ny','I gang','Venter på kunden','Besvaret','Lukket','Spam') then raise exception 'Ukendt status'; end if;
  if p_ansvarlig is distinct from h.ansvarlig then
    if p_ansvarlig is not null and not kp.bruger_har(p_ansvarlig, kp.omraade(h.mode, h.purpose), 'se') then raise exception 'Medarbejderen har ikke adgang til den slags henvendelser. Vælg en anden'; end if;
    perform kp.historik('henvendelser', p_id::text, null, 'ansvarlig', jsonb_build_object('ansvarlig', kp.navn(h.ansvarlig)), jsonb_build_object('ansvarlig', kp.navn(p_ansvarlig)));
  end if;
  if p_status <> h.status then perform kp.historik('henvendelser', p_id::text, null, 'status', jsonb_build_object('status', h.status), jsonb_build_object('status', p_status)); end if;
  if n is distinct from h.note then perform kp.historik('henvendelser', p_id::text, null, 'note', null, null); end if;
  if p_status <> h.status or p_ansvarlig is distinct from h.ansvarlig or n is distinct from h.note then
    update public.henvendelser set status = p_status, ansvarlig = p_ansvarlig, note = n, opdateret = now(), version = version + 1 where id = p_id;
    perform kp.skriv(case when p_status = 'Spam' and h.status <> 'Spam' then 'henvendelse markeret som spam' else 'henvendelse ændret' end, kp.omraade(h.mode, h.purpose), jsonb_build_object('id', left(p_id::text, 8), 'status', p_status));
  end if;
end $$;
-- Kaldes af adm_booking_opret, så booking og henvendelse altid gemmes sammen
create or replace function kp.henvendelse_booket(p_id uuid, p_booking uuid) returns void language plpgsql security definer set search_path = '' as $$
declare h public.henvendelser := kp.besked_hent(p_id, 'rediger');
begin
  update public.henvendelser set booking = p_booking, status = 'Besvaret', opdateret = now(), version = version + 1 where id = p_id;
  perform kp.historik('henvendelser', p_id::text, null, 'booking', jsonb_build_object('status', h.status), jsonb_build_object('status', 'Besvaret'));
  perform kp.skriv('henvendelse lavet om til booking', kp.omraade(h.mode, h.purpose), jsonb_build_object('id', left(p_id::text, 8), 'booking', left(p_booking::text, 8)));
end $$;
-- Ønsker om brugte ure samlet efter mærke og budget. Lukkede ønsker og spam er ikke med
create or replace function public.adm_brugte_ure() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform kp.kraev(coalesce(kp.rolle() in ('ceo','digital_arkitekt','butikschef'), false) and kp.har('henvendelser_salg','se'), 'Du har ikke adgang til ønsker om brugte ure');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'navn', name, 'maerke', coalesce(brand, 'Alle mærker'), 'model', subject, 'budget', coalesce(details->>'budget', 'Ikke oplyst'), 'modtaget', created_at, 'status', status) order by brand nulls last, created_at desc), '[]') from public.henvendelser where mode = 'Besked' and type = 'Brugt ur' and status not in ('Lukket','Spam'));
end $$;

-- ------------------------------------------------------------------ anonyme tal til roller med statistik. Aldrig navne eller enkelte rækker
create or replace function public.adm_statistik() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform kp.kraev(kp.har('statistik','se'), 'Du har ikke adgang til statistik');
  return jsonb_build_object(
    'maaneder', (select jsonb_agg(jsonb_build_object('maaned', to_char(m, 'YYYY-MM'), 'modtaget', (select count(*) from public.henvendelser h where h.mode = 'Booking' and date_trunc('month', h.created_at at time zone 'Europe/Copenhagen') = m),
        'henvendelser', (select count(*) from public.henvendelser h where h.mode = 'Besked' and h.status <> 'Spam' and date_trunc('month', h.created_at at time zone 'Europe/Copenhagen') = m), 'gennemfoert', g, 'aflyst', a, 'udeblevet', u) order by m desc)
      from (select m, count(*) filter (where b.status = 'Gennemført') g, count(*) filter (where b.status = 'Aflyst') a, count(*) filter (where b.status = 'Udeblevet') u
        from generate_series(date_trunc('month', kp.idag()::timestamp) - interval '5 months', date_trunc('month', kp.idag()::timestamp), interval '1 month') m left join public.henvendelser b on b.mode = 'Booking' and left(b.date, 7) = to_char(m, 'YYYY-MM') group by m) x),
    'kilder', (select coalesce(jsonb_agg(jsonb_build_object('navn', k, 'antal', n) order by n desc, k), '[]') from (select kilde k, count(*) n from public.henvendelser where mode = 'Booking' and created_at > now() - interval '90 days' and kilde is not null group by 1) x),
    'formaal', (select coalesce(jsonb_agg(jsonb_build_object('navn', k, 'antal', n) order by n desc, k), '[]') from (select coalesce(purpose, 'Uden formål') k, count(*) n from public.henvendelser where mode = 'Booking' and created_at > now() - interval '90 days' group by 1) x),
    'typer', (select coalesce(jsonb_agg(jsonb_build_object('navn', k, 'antal', n) order by n desc, k), '[]') from (select type k, count(*) n from public.henvendelser where mode = 'Besked' and status <> 'Spam' and created_at > now() - interval '90 days' group by 1) x));
end $$;
create or replace function public.adm_overblik() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare i text := kp.idag()::text; uge text := (kp.idag() + 7)::text;
  bk boolean := kp.har('bookinger_salg','se') or kp.har('bookinger_service','se'); he boolean := kp.har('henvendelser_salg','se') or kp.har('henvendelser_service','se');
begin
  if kp.rolle() is null then raise exception 'Du har ikke adgang' using errcode = '42501'; end if;
  return jsonb_build_object(
    'bookinger', case when bk then (select jsonb_build_object('idag', count(*) filter (where h.date = i and h.status <> 'Aflyst'), 'uge', count(*) filter (where h.date > i and h.date <= uge and h.status <> 'Aflyst'), 'nye', count(*) filter (where h.status = 'Ny'))
      from public.henvendelser h where h.mode = 'Booking' and kp.maa_booking(h.purpose, 'se')) end,
    'henvendelser', case when he then (select jsonb_build_object('nye', count(*) filter (where h.status = 'Ny'), 'gamle', count(*) filter (where h.status in ('Ny','I gang') and h.created_at < now() - interval '24 hours'))
      from public.henvendelser h where h.mode = 'Besked' and kp.har(kp.omraade(h.mode, h.purpose), 'se')) end,
    'idag', case when bk then (select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'tid', h.time, 'fornavn', split_part(trim(h.name), ' ', 1), 'formaal', h.purpose, 'status', h.status) order by h.time, h.created_at), '[]'::jsonb)
      from public.henvendelser h where h.mode = 'Booking' and h.date = i and h.status <> 'Aflyst' and kp.maa_booking(h.purpose, 'se')) end,
    'produkter', case when kp.har('produkter','se') then public.adm_produkt_tal() end,
    'fejl', case when kp.fuld() then (select count(*) from public.kp_fejl f where f.tid > now() - interval '24 hours') end);
end $$;

-- ------------------------------------------------------------------ hvem må kalde hvad
do $$ declare f record; begin
  for f in select p.oid::regprocedure sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where (n.nspname = 'public' and (p.proname like 'adm\_%' or p.proname like 'srv\_%')) or (n.nspname = 'kp' and p.proname in ('emne_da','budget_da','type_af','er_spam','besked_hent','book_medarbejdere','henv_medarbejdere','henvendelse_booket')) loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname like 'adm\_%' then execute format('grant execute on function %s to authenticated', f.sig);
    elsif f.proname like 'srv\_%' then execute format('grant execute on function %s to service_role', f.sig); end if;
  end loop; end $$;
notify pgrst, 'reload schema';
