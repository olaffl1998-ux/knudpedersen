-- ADMIN TRIN 6: ÅBNINGSTIDER OG INDHOLD. Åbningstider, besked øverst, medarbejdere, servicepriser, nyheder, kampagnebannere og historien.
-- Kræver 01 til 06. Kan køres igen uden at ændre data. Kampagner og historien lægges ind af srv_indhold_start (kaldes én gang af serveren).

-- ------------------------------------------------------------------ rettigheder efter trin 6
create or replace function kp.omraader() returns text[] language sql immutable set search_path = '' as $$
  select array['produkter','produktstatus','produkttekster','priser','import_eksport','billeder','bookinger_salg','bookinger_service','henvendelser_salg','henvendelser_service','nyhedsbrev','nyheder','i_fokus','kampagner','aabningstider','saerlige_tider','topbesked','medarbejdere','medarbejdertekster','servicepriser','statistik'] $$;
insert into public.kp_rolle_rettigheder select r, o, h from (values
  ('butikschef','nyheder,kampagner,topbesked,saerlige_tider,servicepriser,medarbejdertekster','se,opret,rediger,offentliggoer'),
  ('salgsraadgiver','saerlige_tider,topbesked','se,opret,rediger,offentliggoer'),
  ('salgsraadgiver','aabningstider,nyheder,kampagner,medarbejdere,servicepriser','se'),
  ('marketing','medarbejdertekster','se,rediger,offentliggoer'), ('marketing','medarbejdere','se'),
  ('urmager_guldsmed','aabningstider,topbesked,nyheder,kampagner,medarbejdere,servicepriser','se'),
  ('gaest','aabningstider,topbesked,nyheder,kampagner,medarbejdere,servicepriser','se')) v(r, os, hs), unnest(string_to_array(os, ',')) o, unnest(string_to_array(hs, ',')) h on conflict do nothing;

-- Samme funktioner som i 01, nu med den fælles liste over områder
create or replace function public.adm_mig() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := nullif(kp.jwt()->>'sub','')::uuid; r text; aktuel text := kp.rolle(); p public.kp_profiler;
begin
  select * into p from public.kp_profiler where user_id = u;
  select rolle into r from public.kp_brugerroller where user_id = u;
  if p.user_id is null or not p.aktiv or (p.slutdato is not null and p.slutdato < kp.idag()) or not kp.session_ok() then return jsonb_build_object('adgang', false); end if;
  if aktuel is null then return jsonb_build_object('adgang', false, 'tofaktor', case when kp.har_faktor(u) then 'kode' else 'opsaet' end); end if;
  return jsonb_build_object('adgang', true, 'id', u, 'email', p.email, 'fornavn', p.fornavn, 'efternavn', p.efternavn, 'rolle', r, 'rollenavn', kp.rollenavn(r),
    'fuld', kp.fuld(), 'harTofaktor', kp.har_faktor(u), 'slutdato', p.slutdato, 'foersteBesoegIdag', p.sidst_velkommen is distinct from kp.idag(),
    'rettigheder', (select coalesce(jsonb_agg(o || '.' || h), '[]'::jsonb) from unnest(kp.omraader() || array['indstillinger','brugere','log','teknik']) o, unnest(array['se','opret','rediger','offentliggoer','eksporter','slet']) h where kp.har(o, h)),
    'nyeBookinger', (select count(*) from public.henvendelser x where x.mode = 'Booking' and x.status = 'Ny' and kp.har(kp.omraade(x.mode, x.purpose), 'se')),
    'nyeHenvendelser', (select count(*) from public.henvendelser x where x.mode <> 'Booking' and x.status = 'Ny' and kp.har(kp.omraade(x.mode, x.purpose), 'se')),
    'maaSeBookinger', kp.har('bookinger_salg','se') or kp.har('bookinger_service','se'), 'maaSeHenvendelser', kp.har('henvendelser_salg','se') or kp.har('henvendelser_service','se'),
    'beskeder', (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'tekst', b.tekst, 'tid', b.oprettet) order by b.id desc), '[]'::jsonb) from public.kp_beskeder b where b.til = u and b.laest is null));
end $$;
create or replace function public.adm_saet_rettighed(p_user uuid, p_omraade text, p_handling text, p_tilladt boolean) returns void language plpgsql security definer set search_path = '' as $$
declare r text;
begin
  perform kp.kraev_bruger(p_user, false);
  perform kp.kraev_frisk();
  select rolle into r from public.kp_brugerroller where user_id = p_user;
  perform kp.kraev(r not in ('ceo','digital_arkitekt'), 'Brugere med fuld adgang kan ikke tilpasses. Skift rollen i stedet');
  perform kp.kraev(p_omraade = any (kp.omraader()), 'Området kan ikke gives til andre roller');
  perform kp.kraev(p_handling in ('se','opret','rediger','offentliggoer','eksporter','slet'), 'Ukendt rettighed');
  -- Samme som rollens standard gemmes ikke som en afvigelse
  if p_tilladt is null or p_tilladt = exists (select 1 from public.kp_rolle_rettigheder where rolle = r and omraade = p_omraade and handling = p_handling) then
    delete from public.kp_bruger_rettigheder where user_id = p_user and omraade = p_omraade and handling = p_handling;
  else
    insert into public.kp_bruger_rettigheder values (p_user, p_omraade, p_handling, p_tilladt) on conflict (user_id, omraade, handling) do update set tilladt = excluded.tilladt;
  end if;
  perform kp.skriv('rettighed ændret', 'brugere', jsonb_build_object('bruger', (select email from public.kp_profiler where user_id = p_user), 'ret', p_omraade || '.' || p_handling, 'tilladt', p_tilladt));
end $$;

-- ------------------------------------------------------------------ indhold: kladde er det, der redigeres. offentlig er det, hjemmesiden viser
create table if not exists public.kp_indhold (
  id uuid primary key default gen_random_uuid(), type text not null check (type in ('medarbejder','servicepris','nyhed','kampagne','besked','historie')),
  raekke int not null default 0, kladde jsonb not null, offentlig jsonb, version int not null default 1, oprettet timestamptz not null default now(), aendret timestamptz not null default now(), af text);
create index if not exists kp_indhold_type on public.kp_indhold (type, raekke);
alter table public.kp_indhold enable row level security;
revoke all on public.kp_indhold from anon, authenticated;
-- Den gamle tabel til nyheder bruges ikke mere
revoke all on public.nyheder from anon, authenticated;

create or replace function kp.indhold_omraade(p_type text) returns text language sql immutable set search_path = '' as $$
  select case p_type when 'medarbejder' then 'medarbejdere' when 'servicepris' then 'servicepriser' when 'nyhed' then 'nyheder' when 'kampagne' then 'kampagner' when 'besked' then 'topbesked' end $$;
-- Historien kan kun ses og rettes af CEO og Digital Arkitekt
create or replace function kp.maa_indhold(p_type text, p_handling text) returns boolean language sql stable security definer set search_path = '' as $$
  select case when p_type = 'historie' then kp.fuld() else coalesce(kp.har(kp.indhold_omraade(p_type), p_handling), false) end $$;
create or replace function kp.indhold_navn(p_type text, d jsonb) returns text language sql immutable set search_path = '' as $$
  select left(case p_type when 'medarbejder' then d->>'navn' when 'servicepris' then d->>'navn_da' when 'nyhed' then d->>'titel_da' when 'kampagne' then concat_ws(': ', d->>'maerke', d->>'titel_da') when 'besked' then d->>'tekst_da' else concat_ws(' ', d->>'aar', d->>'titel_da') end, 120) $$;
create or replace function kp.er_dato(t text) returns boolean language plpgsql immutable set search_path = '' as $$
begin return t ~ '^\d{4}-\d{2}-\d{2}$' and t::date is not null; exception when others then return false; end $$;

-- Kun kendte felter kommer med, tekster får luft og styretegn fjernet, og adresser kontrolleres
create or replace function kp.indhold_ren(p_type text, p jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare r jsonb := '{}'; k text; v text; maks int; felter text[] := case p_type
  when 'medarbejder' then array['navn','rolle_da','rolle_en','tekst_da','tekst_en','billede'] when 'servicepris' then array['navn_da','navn_en','note_da','note_en','fra']
  when 'nyhed' then array['titel_da','titel_en','dato','tekst_da','tekst_en','billede','alt_da','alt_en'] when 'kampagne' then array['maerke','titel_da','titel_en','link','link_en','billede','mobil','slut']
  when 'besked' then array['tekst_da','tekst_en','start','slut'] else array['aar','titel_da','titel_en','kort_da','kort_en','tekst_da','tekst_en','billede','alt_da','alt_en'] end;
begin
  foreach k in array felter loop
    v := nullif(trim(regexp_replace(coalesce(p->>k,''), '[\u0001-\u0008\u000b-\u001f\u007f]', '', 'g')), '');
    maks := case when p_type = 'besked' and k like 'tekst%' then 160 when p_type = 'medarbejder' and k like 'tekst%' then 600 when k like 'tekst%' then 5000 when k in ('billede','mobil','link','link_en','kort_da','kort_en') then 400 else 160 end;
    if length(v) > maks then raise exception 'Teksten må højst være % tegn. Den er nu % tegn', maks, length(v); end if;
    if v is not null and k in ('dato','start','slut') and not kp.er_dato(v) then raise exception 'Datoen er ikke gyldig'; end if;
    if v is not null and k in ('billede','mobil') and v !~ '^(lager/[0-9a-z_-]+\.(jpg|webp|png)|/billeder/[^\\?#]+)$' then raise exception 'Billedet er ikke gyldigt. Tilføj det igen'; end if;
    if v is not null and k in ('link','link_en') and v !~ '^(/([^/\\\s][^\\\s]*)?|https://[^\s"<>\\]+)$' then raise exception 'Linket skal begynde med / eller https://'; end if;
    if v is not null and k = 'fra' and (v !~ '^\d{1,6}$' or v::int = 0) then raise exception 'Prisen skal være et helt tal i kroner'; end if;
    if v is not null and k = 'aar' and v !~ '^(18|19|20)\d\d$' then raise exception 'Skriv årstallet med fire cifre'; end if;
    r := r || jsonb_build_object(k, case when k = 'fra' then to_jsonb(v::int) else to_jsonb(v) end);
  end loop;
  if r->>'slut' < r->>'start' then raise exception 'Slutdatoen skal ligge efter startdatoen'; end if;
  -- Indhold om Rolex skal godkendes af Rolex og er låst for alle
  if p_type in ('kampagne','nyhed','besked') and r::text ~* 'rolex' then raise exception 'Indhold om Rolex skal godkendes af Rolex og kan ikke lægges op her'; end if;
  if kp.indhold_navn(p_type, r) is null or kp.indhold_navn(p_type, r) = '' then raise exception '%', case p_type when 'medarbejder' then 'Skriv et navn' when 'servicepris' then 'Skriv navnet på ydelsen' when 'besked' then 'Skriv en besked' else 'Skriv en overskrift' end; end if;
  return r;
end $$;
-- Hvad mangler, før det kan vises på hjemmesiden?
create or replace function kp.indhold_mangler(p_type text, d jsonb) returns text language sql immutable set search_path = '' as $$
  select string_agg(n, ', ' order by i) from (values ('medarbejder','navn','navn',1),('medarbejder','rolle_da','rolle',2),('servicepris','navn_da','navn',1),('servicepris','fra','pris',2),('nyhed','titel_da','overskrift',1),('nyhed','dato','dato',2),('nyhed','tekst_da','tekst',3),
    ('kampagne','maerke','mærke',1),('kampagne','titel_da','overskrift',2),('kampagne','link','link',3),('kampagne','billede','billede',4),('besked','tekst_da','besked',1),('besked','start','startdato',2),('besked','slut','slutdato',3),
    ('historie','aar','årstal',1),('historie','titel_da','overskrift',2),('historie','tekst_da','tekst',3)) x(t, k, n, i) where t = p_type and d->>k is null $$;

-- ------------------------------------------------------------------ admin: indhold
create or replace function public.adm_indhold(p_type text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform kp.kraev(kp.maa_indhold(p_type, 'se'), 'Du har ikke adgang til dette indhold');
  return jsonb_build_object('raekker', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'kladde', kladde, 'offentlig', offentlig, 'version', version, 'aendret', aendret, 'af', af, 'mangler', kp.indhold_mangler(type, kladde))
      order by case when type in ('nyhed','besked') then coalesce(kladde->>'dato', kladde->>'start', '9999') end desc, case when type = 'historie' then kladde->>'aar' end, raekke, oprettet), '[]') from public.kp_indhold where type = p_type),
    'maa', jsonb_build_object('opret', kp.maa_indhold(p_type, 'opret'), 'rediger', kp.maa_indhold(p_type, 'rediger'), 'offentliggoer', kp.maa_indhold(p_type, 'offentliggoer') or (p_type = 'medarbejder' and kp.har('medarbejdertekster','offentliggoer')), 'slet', kp.maa_indhold(p_type, 'slet'),
      'tekster', p_type = 'medarbejder' and kp.har('medarbejdertekster','rediger'), 'billeder', kp.har('billeder','opret')));
end $$;
create or replace function kp.indhold_hent(p_id uuid, p_version int) returns public.kp_indhold language plpgsql security definer set search_path = '' as $$
declare h public.kp_indhold;
begin
  select * into h from public.kp_indhold where id = p_id for update;
  if h.id is null then raise exception 'Indholdet findes ikke mere'; end if;
  perform kp.kraev(kp.maa_indhold(h.type, 'se'), 'Du har ikke adgang til dette indhold');
  if h.version is distinct from p_version then raise exception 'Indholdet er ændret af en anden, mens du havde det åbent. Luk det, og åbn det igen for at se ændringen'; end if;
  return h;
end $$;
create or replace function kp.indhold_historik(h public.kp_indhold, p_handling text, p_foer jsonb, p_efter jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare o text := coalesce(kp.indhold_omraade(h.type), 'historie'); n text := kp.indhold_navn(h.type, coalesce(p_efter, p_foer));
begin
  perform kp.historik(o, h.id::text, n, p_handling, p_foer, p_efter);
  perform kp.skriv('indhold ' || p_handling, o, jsonb_build_object('navn', n));
end $$;
-- Gemmer kladden, og offentliggør den, hvis p_ud er sand. Marketing må kun rette teksten på en medarbejder
create or replace function public.adm_indhold_gem(p_type text, p_id uuid, p jsonb, p_version int, p_ud boolean) returns uuid language plpgsql security definer set search_path = '' as $$
declare h public.kp_indhold; d jsonb; m text;
begin
  if p_id is null then
    perform kp.kraev(kp.maa_indhold(p_type, 'opret'), 'Du har ikke adgang til at oprette dette indhold');
    d := kp.indhold_ren(p_type, p);
    insert into public.kp_indhold (type, kladde, af, raekke) values (p_type, d, kp.mit_navn(), coalesce((select max(raekke) + 1 from public.kp_indhold where type = p_type), 0)) returning * into h;
    perform kp.indhold_historik(h, 'oprettet', null, d);
  else
    h := kp.indhold_hent(p_id, p_version);
    if h.type = 'medarbejder' and not kp.maa_indhold(h.type, 'rediger') then
      perform kp.kraev(kp.har('medarbejdertekster','rediger'), 'Du har ikke adgang til at rette medarbejdere');
      d := kp.indhold_ren(h.type, h.kladde || jsonb_build_object('tekst_da', p->'tekst_da', 'tekst_en', p->'tekst_en'));
      perform kp.kraev(kp.indhold_ren(h.type, p) = d, 'Du kan kun rette teksten om medarbejderen');
    else
      perform kp.kraev(kp.maa_indhold(h.type, 'rediger'), 'Du har ikke adgang til at rette dette indhold');
      d := kp.indhold_ren(h.type, p);
    end if;
    if d is distinct from h.kladde then
      update public.kp_indhold set kladde = d, aendret = now(), af = kp.mit_navn(), version = version + 1 where id = p_id;
      perform kp.indhold_historik(h, 'rettet', h.kladde, d);
    end if;
  end if;
  if p_ud then
    perform kp.kraev(kp.maa_indhold(h.type, 'offentliggoer') or (h.type = 'medarbejder' and h.offentlig is not null and kp.har('medarbejdertekster','offentliggoer')), 'Du har ikke adgang til at offentliggøre. Gem det som kladde');
    m := kp.indhold_mangler(h.type, d);
    if m is not null then raise exception 'Det kan ikke offentliggøres endnu. Der mangler: %', m; end if;
    if h.type = 'besked' then
      perform pg_advisory_xact_lock(18870106);
      if d->>'slut' < kp.idag()::text then raise exception 'Slutdatoen er gået, så beskeden vil ikke blive vist'; end if;
      select offentlig->>'tekst_da' into m from public.kp_indhold x where x.type = 'besked' and x.id <> h.id and x.offentlig is not null and x.offentlig->>'start' <= d->>'slut' and x.offentlig->>'slut' >= d->>'start' limit 1;
      if m is not null then raise exception 'Der kan kun vises én besked ad gangen. "%" vises i samme periode. Ret datoerne, eller fjern den anden besked først', m; end if;
    end if;
    if d is distinct from h.offentlig then
      update public.kp_indhold set offentlig = d, aendret = now(), af = kp.mit_navn(), version = version + 1 where id = h.id;
      perform kp.indhold_historik(h, 'offentliggjort', h.offentlig, d);
    end if;
  end if;
  return h.id;
end $$;
create or replace function public.adm_indhold_fjern(p_id uuid, p_version int) returns void language plpgsql security definer set search_path = '' as $$
declare h public.kp_indhold := kp.indhold_hent(p_id, p_version);
begin
  perform kp.kraev(kp.maa_indhold(h.type, 'offentliggoer'), 'Du har ikke adgang til at fjerne indhold fra hjemmesiden');
  if h.offentlig is null then return; end if;
  if h.type = 'historie' and (select count(*) from public.kp_indhold where type = 'historie' and offentlig is not null) < 2 then raise exception 'Historien skal have mindst ét kapitel'; end if;
  update public.kp_indhold set offentlig = null, aendret = now(), af = kp.mit_navn(), version = version + 1 where id = p_id;
  perform kp.indhold_historik(h, 'fjernet fra siden', h.offentlig, null);
end $$;
-- En kladde, der aldrig har været vist, kan slettes af dem, der må oprette. Ellers kun af CEO og Digital Arkitekt. Teksten bliver i historikken
create or replace function public.adm_indhold_slet(p_id uuid, p_version int) returns void language plpgsql security definer set search_path = '' as $$
declare h public.kp_indhold := kp.indhold_hent(p_id, p_version);
begin
  perform kp.kraev(kp.maa_indhold(h.type, 'slet') or (kp.maa_indhold(h.type, 'opret') and h.offentlig is null and not exists (select 1 from public.kp_historik x where x.emne = p_id::text and x.handling = 'offentliggjort')), 'Du har ikke adgang til at slette. Fjern det fra siden i stedet');
  if h.offentlig is not null then raise exception 'Fjern det fra siden, før du sletter det'; end if;
  delete from public.kp_indhold where id = p_id;
  perform kp.indhold_historik(h, 'slettet', h.kladde, null);
end $$;
create or replace function public.adm_indhold_raekke(p_type text, p_ids uuid[]) returns void language plpgsql security definer set search_path = '' as $$
declare f jsonb;
begin
  perform kp.kraev(kp.maa_indhold(p_type, 'rediger') and kp.maa_indhold(p_type, 'offentliggoer'), 'Du har ikke adgang til at ændre rækkefølgen');
  select jsonb_agg(kp.indhold_navn(type, kladde) order by raekke, oprettet) into f from public.kp_indhold where type = p_type;
  update public.kp_indhold x set raekke = n.nr from unnest(p_ids) with ordinality n(id, nr) where x.id = n.id and x.type = p_type;
  perform kp.historik(kp.indhold_omraade(p_type), 'raekke', 'Rækkefølge', 'rækkefølge ændret', jsonb_build_object('raekkefoelge', f), jsonb_build_object('raekkefoelge', (select jsonb_agg(kp.indhold_navn(type, kladde) order by raekke, oprettet) from public.kp_indhold where type = p_type)));
end $$;

-- ------------------------------------------------------------------ åbningstider. uge: 7 dage fra søndag, hver null eller {"a":"10:00","l":"17:30"}. datoer: {"2026-12-24": {"da":"Juleaften","en":"Christmas Eve"}} (uden a og l er der lukket)
create or replace function kp.tider() returns jsonb language sql stable security definer set search_path = '' as $$
  select '{"uge":null,"datoer":{},"version":0}'::jsonb || coalesce(kp.indstilling('aabningstider'), '{}'::jsonb) $$;
create or replace function kp.ren_tid(p jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare a text := nullif(p->>'a',''); l text := nullif(p->>'l','');
begin
  if a is null and l is null then return null; end if;
  if a is null or l is null then raise exception 'Skriv både åbningstid og lukketid, eller vælg Lukket'; end if;
  if a !~ '^([01]\d|2[0-3]):[0-5]\d$' or l !~ '^([01]\d|2[0-3]):[0-5]\d$' then raise exception 'Skriv tiden som 10:00'; end if;
  if l <= a then raise exception 'Lukketid skal ligge efter åbningstid'; end if;
  return jsonb_build_object('a', a, 'l', l);
end $$;
-- Bookinger, som ikke passer med tiderne. Navnet er kun med, hvis brugeren må se bookingen
create or replace function kp.ramte(p_dato date, t jsonb) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', case when kp.maa_booking(h.purpose, 'se') then h.id end, 'dato', h.date, 'tid', h.time, 'navn', case when kp.maa_booking(h.purpose, 'se') then h.name end) order by h.time), '[]') from public.henvendelser h
  where h.mode = 'Booking' and h.date = p_dato::text and h.status in ('Ny','Bekræftet') and kp.moede_start(h.date, h.time) > now()
    and (t is null or t->>'a' is null or kp.minut(h.time) < kp.minut(t->>'a') or kp.minut(h.time) + coalesce(h.varighed, 60) > kp.minut(t->>'l')) $$;
create or replace function kp.tider_gem(f jsonb, n jsonb) returns void language sql security definer set search_path = '' as $$
  select kp.saet('aabningstider', n || jsonb_build_object('version', (f->>'version')::int + 1, 'datoer', (select coalesce(jsonb_object_agg(k, v), '{}') from jsonb_each(n->'datoer') e(k, v) where k >= (kp.idag() - 60)::text))) $$;
create or replace function kp.tider_laas(p_version int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare f jsonb;
begin
  perform pg_advisory_xact_lock(18870105);
  f := kp.tider();
  if (f->>'version')::int is distinct from p_version then raise exception 'Åbningstiderne er ændret af en anden, mens du havde siden åben. Genindlæs siden, og prøv igen'; end if;
  return f;
end $$;
create or replace function public.adm_tider() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform kp.kraev(kp.har('aabningstider','se'), 'Du har ikke adgang til åbningstider');
  return kp.tider() || jsonb_build_object('maaUge', kp.har('aabningstider','rediger') and kp.har('aabningstider','offentliggoer'), 'maaDage', kp.har('saerlige_tider','rediger') and kp.har('saerlige_tider','offentliggoer'), 'maaBooking', kp.har('bookinger_salg','se') or kp.har('bookinger_service','se'));
end $$;
-- Bookinger aflyses aldrig. Første kald fortæller, hvilke der rammes, og intet gemmes, før brugeren vælger at fortsætte
create or replace function public.adm_tider_uge(p_uge jsonb, p_version int, p_alligevel boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare f jsonb; u jsonb := '[]'; i int; b jsonb;
begin
  perform kp.kraev(kp.har('aabningstider','rediger') and kp.har('aabningstider','offentliggoer'), 'Du har ikke adgang til at ændre de faste åbningstider');
  if jsonb_typeof(p_uge) is distinct from 'array' or jsonb_array_length(p_uge) <> 7 then raise exception 'Ugen skal have syv dage'; end if;
  for i in 0..6 loop u := u || jsonb_build_array(kp.ren_tid(p_uge->i)); end loop;
  if u = '[null,null,null,null,null,null,null]' then raise exception 'Mindst én dag skal være åben'; end if;
  f := kp.tider_laas(p_version);
  -- Dage med særlige tider følger ikke ugen. Er dagen en helligdag, kan der ikke ligge bookinger
  select coalesce(jsonb_agg(x order by x->>'dato', x->>'tid'), '[]') into b from (select distinct h.date from public.henvendelser h where h.mode = 'Booking' and h.date >= kp.idag()::text and h.status in ('Ny','Bekræftet') and not (f->'datoer') ? h.date) d,
    jsonb_array_elements(kp.ramte(d.date::date, nullif(u->(extract(dow from d.date::date)::int), 'null'))) x;
  if jsonb_array_length(b) > 0 and not coalesce(p_alligevel, false) then return jsonb_build_object('gemt', false, 'bookinger', b); end if;
  if u is distinct from f->'uge' then
    perform kp.tider_gem(f, f || jsonb_build_object('uge', u));
    perform kp.historik('aabningstider', 'uge', 'Faste åbningstider', 'rettet', jsonb_build_object('uge', f->'uge'), jsonb_build_object('uge', u));
    perform kp.skriv('faste åbningstider ændret', 'aabningstider', jsonb_build_object('bookinger', jsonb_array_length(b)));
  end if;
  return jsonb_build_object('gemt', true, 'bookinger', b);
end $$;
-- p: [{"dato":"2026-12-24","a":null,"l":null,"da":"Juleaften","en":"Christmas Eve"}, …]
create or replace function public.adm_tider_dage(p jsonb, p_version int, p_alligevel boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare f jsonb; n jsonb; x jsonb; t jsonb; ny jsonb; b jsonb := '[]';
begin
  perform kp.kraev(kp.har('saerlige_tider','rediger') and kp.har('saerlige_tider','offentliggoer'), 'Du har ikke adgang til at ændre særlige åbningstider');
  if jsonb_typeof(p) is distinct from 'array' or jsonb_array_length(p) not between 1 and 62 then raise exception 'Vælg mellem 1 og 62 dage'; end if;
  f := kp.tider_laas(p_version); n := f->'datoer';
  for x in select * from jsonb_array_elements(p) loop
    if not kp.er_dato(coalesce(x->>'dato','')) then raise exception 'Vælg en dato'; end if;
    if (x->>'dato')::date not between kp.idag() and kp.idag() + 800 then raise exception 'Datoen skal ligge mellem i dag og to år frem'; end if;
    if length(coalesce(x->>'da','')) > 60 or length(coalesce(x->>'en','')) > 60 then raise exception 'Navnet på dagen må højst være 60 tegn'; end if;
    perform kp.laas_dag((x->>'dato')::date);
    t := kp.ren_tid(x);
    b := b || kp.ramte((x->>'dato')::date, t);
    n := n || jsonb_build_object(x->>'dato', coalesce(t, '{}') || jsonb_build_object('da', trim(coalesce(x->>'da','')), 'en', trim(coalesce(x->>'en',''))));
  end loop;
  if jsonb_array_length(b) > 0 and not coalesce(p_alligevel, false) then return jsonb_build_object('gemt', false, 'bookinger', b); end if;
  for x in select * from jsonb_array_elements(p) loop
    ny := n->(x->>'dato');
    if ny is distinct from f->'datoer'->(x->>'dato') then
      perform kp.historik('aabningstider', x->>'dato', coalesce(nullif(ny->>'da',''), 'Særlig åbningstid'), case when f->'datoer' ? (x->>'dato') then 'rettet' else 'oprettet' end, f->'datoer'->(x->>'dato'), ny);
    end if;
  end loop;
  if n is distinct from f->'datoer' then
    perform kp.tider_gem(f, f || jsonb_build_object('datoer', n));
    perform kp.skriv('særlige åbningstider ændret', 'aabningstider', jsonb_build_object('fra', (select min(y->>'dato') from jsonb_array_elements(p) y), 'antal', jsonb_array_length(p), 'bookinger', jsonb_array_length(b)));
  end if;
  return jsonb_build_object('gemt', true, 'bookinger', b);
end $$;
-- Dagen følger igen de faste tider eller helligdagen. p_tid er dagens tid bagefter (regnes ud på serveren), så bookinger uden for den kan vises
create or replace function public.adm_tider_dag_fjern(p_dato text, p_tid jsonb, p_version int, p_alligevel boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare f jsonb; b jsonb;
begin
  perform kp.kraev(kp.har('saerlige_tider','rediger') and kp.har('saerlige_tider','offentliggoer'), 'Du har ikke adgang til at ændre særlige åbningstider');
  f := kp.tider_laas(p_version);
  if not (f->'datoer') ? p_dato then return jsonb_build_object('gemt', true, 'bookinger', '[]'::jsonb); end if;
  perform kp.laas_dag(p_dato::date);
  b := kp.ramte(p_dato::date, kp.ren_tid(p_tid));
  if jsonb_array_length(b) > 0 and not coalesce(p_alligevel, false) then return jsonb_build_object('gemt', false, 'bookinger', b); end if;
  perform kp.tider_gem(f, f || jsonb_build_object('datoer', (f->'datoer') - p_dato));
  perform kp.historik('aabningstider', p_dato, coalesce(nullif(f->'datoer'->p_dato->>'da',''), 'Særlig åbningstid'), 'fjernet', f->'datoer'->p_dato, null);
  perform kp.skriv('særlige åbningstider ændret', 'aabningstider', jsonb_build_object('fra', p_dato, 'antal', 1, 'bookinger', jsonb_array_length(b)));
  return jsonb_build_object('gemt', true, 'bookinger', b);
end $$;

-- ------------------------------------------------------------------ den offentlige side: kun det, der er offentliggjort
create or replace function public.pub_indhold() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('startet', kp.indstilling('indhold_flyttet') is not null, 'tider', jsonb_build_object('uge', kp.tider()->'uge', 'datoer', kp.tider()->'datoer'),
    'besked', (select jsonb_build_object('id', id, 'tekst_da', offentlig->>'tekst_da', 'tekst_en', offentlig->>'tekst_en') from public.kp_indhold where type = 'besked' and offentlig->>'start' <= kp.idag()::text and offentlig->>'slut' >= kp.idag()::text order by aendret desc limit 1),
    'l', (select coalesce(jsonb_object_agg(type, l), '{}') from (select type, jsonb_agg(jsonb_strip_nulls(offentlig) || jsonb_build_object('id', id) order by case when type = 'nyhed' then offentlig->>'dato' end desc, case when type = 'historie' then offentlig->>'aar' end, raekke, oprettet) l
      from public.kp_indhold where offentlig is not null and type <> 'besked' and (type <> 'kampagne' or coalesce(offentlig->>'slut', '9999') >= kp.idag()::text) and (type <> 'nyhed' or offentlig->>'dato' <= kp.idag()::text) group by type) x)) $$;
create or replace function public.srv_indhold_start(p jsonb) returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform pg_advisory_xact_lock(18870107);
  if kp.indstilling('indhold_flyttet') is not null then return 0; end if;
  insert into public.kp_indhold (type, raekke, kladde, offentlig, af) select t, nr, kp.indhold_ren(t, x), kp.indhold_ren(t, x), 'Hjemmesiden' from unnest(array['kampagne','historie']) t, jsonb_array_elements(p->t) with ordinality e(x, nr);
  get diagnostics n = row_count;
  perform kp.saet('indhold_flyttet', jsonb_build_object('antal', n, 'tid', now()));
  insert into public.kp_historik (bruger, omraade, emne, emnenavn, handling, efter) values ('Hjemmesiden', 'indhold', 'alle', 'Kampagner og historie', 'flyttet til databasen', jsonb_build_object('antal', n));
  return n;
end $$;

-- ------------------------------------------------------------------ hvem må kalde hvad
do $$ declare f record; begin
  for f in select p.oid::regprocedure sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where (n.nspname = 'public' and (p.proname like 'adm\_%' or p.proname like 'srv\_%')) or (n.nspname = 'public' and p.proname = 'pub_indhold')
              or (n.nspname = 'kp' and p.proname in ('omraader','indhold_omraade','maa_indhold','indhold_navn','er_dato','indhold_ren','indhold_mangler','indhold_hent','indhold_historik','tider','ren_tid','ramte','tider_gem','tider_laas')) loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname like 'adm\_%' then execute format('grant execute on function %s to authenticated', f.sig);
    elsif f.proname like 'srv\_%' then execute format('grant execute on function %s to service_role', f.sig);
    elsif f.proname = 'pub_indhold' then execute format('grant execute on function %s to anon, authenticated, service_role', f.sig); end if;
  end loop; end $$;
notify pgrst, 'reload schema';
