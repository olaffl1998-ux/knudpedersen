-- ADMIN TRIN 3: produkter i databasen, historik med før og efter, import, billeder og "I fokus".
-- Kræver 01, 02 og 03. Kan køres igen uden at ændre produkter. Produkterne flyttes af srv_produkter_start (kaldes én gang af serveren).

-- ------------------------------------------------------------------ rettigheder efter trin 3
insert into public.kp_rolle_rettigheder values ('butikschef','i_fokus','se'),('butikschef','i_fokus','rediger'),('butikschef','i_fokus','offentliggoer'),('salgsraadgiver','priser','se') on conflict do nothing;
-- Kun CEO og Digital Arkitekt må slette permanent
delete from public.kp_rolle_rettigheder where omraade = 'produkter' and handling = 'slet';
delete from public.kp_bruger_rettigheder where omraade = 'produkter' and handling = 'slet' and tilladt;

-- ------------------------------------------------------------------ tabeller (kun adgang gennem funktionerne)
create table if not exists public.kp_maerker (kategori text not null check (kategori in ('ur','smykke','pen','tilbehoer')), slug text not null, navn text not null, primary key (kategori, slug));
insert into public.kp_maerker values
  ('ur','tudor','Tudor'),('ur','omega','Omega'),('ur','breitling','Breitling'),('ur','chopard','Chopard'),('ur','glashutte-original','Glashütte Original'),('ur','grand-seiko','Grand Seiko'),('ur','tag-heuer','TAG Heuer'),
  ('ur','longines','Longines'),('ur','baume-mercier','Baume & Mercier'),('ur','oris','Oris'),('ur','doxa','Doxa'),('ur','montblanc','Montblanc'),('ur','gucci','Gucci'),('ur','ole-mathiesen','Ole Mathiesen'),
  ('smykke','marselis','Marselis Jewellery'),('smykke','georg-jensen','Georg Jensen'),('smykke','chopard','Chopard'),('smykke','gucci','Gucci'),('pen','montblanc','Montblanc'),('tilbehoer','montblanc','Montblanc')
on conflict (kategori, slug) do update set navn = excluded.navn;

create table if not exists public.kp_produkter (
  nr bigint generated always as identity primary key,
  noegle text not null unique,                       -- samme id som på hjemmesiden: ur:…, smykke:mærke/…, pen:…
  slug text not null,                                -- produktets adresse. Ændres aldrig, når produktet har været offentliggjort
  kategori text not null, maerke text not null,
  navn text not null check (length(trim(navn)) between 1 and 200), navn_en text check (length(navn_en) <= 200),
  ref text not null default '' check (length(ref) <= 80),
  pris integer check (pris between 1 and 100000000), -- null = "Pris på forespørgsel"
  stoerrelse text check (length(stoerrelse) <= 60), materiale text check (length(materiale) <= 120), urvaerk text check (length(urvaerk) <= 160), vandtaethed text check (length(vandtaethed) <= 60),
  leveres_paa text check (leveres_paa in ('Rem','Lænke')), kollektion text check (length(kollektion) <= 120), skive text check (length(skive) <= 120),
  type text check (type in ('Ringe','Øreringe','Halskæder','Armbånd','Manchetknapper','Andet')),
  tekst_da text check (length(tekst_da) <= 4000), tekst_en text check (length(tekst_en) <= 4000),
  billeder jsonb not null default '[]' check (jsonb_typeof(billeder) = 'array'),
  status text not null default 'Spørg butikken' check (status in ('I butikken','Kan skaffes','Spørg butikken','Udgået')),
  synlighed text not null default 'Kladde' check (synlighed in ('Kladde','Offentliggjort','Arkiveret')),
  gennemgaaet timestamptz, gennemgaaet_af text,
  gl_id text, raekke integer not null default 1000000,
  oprettet timestamptz not null default now(), opdateret timestamptz not null default now(),
  foerst_offentliggjort timestamptz,
  aendret boolean not null default true,             -- er produktet ændret, siden det blev flyttet? Kun ændrede produkter sendes til hjemmesiden
  version integer not null default 1,
  foreign key (kategori, maerke) references public.kp_maerker (kategori, slug)
);
create index if not exists kp_produkter_ref on public.kp_produkter (lower(ref));
create table if not exists public.kp_produkter_slettet (noegle text primary key, tid timestamptz not null default now());

-- Fælles historik for produkter, indhold og åbningstider. Ingen kan rette eller slette i den
create table if not exists public.kp_historik (
  id bigint generated always as identity primary key, tid timestamptz not null default now(),
  bruger_id uuid, bruger text, omraade text not null, emne text not null, emnenavn text, handling text not null, foer jsonb, efter jsonb
);
create index if not exists kp_historik_emne on public.kp_historik (omraade, emne, id desc);
drop trigger if exists kp_historik_laast on public.kp_historik;
create trigger kp_historik_laast before update or delete on public.kp_historik for each row execute function kp.log_laast();
drop trigger if exists kp_historik_laast_alt on public.kp_historik;
create trigger kp_historik_laast_alt before truncate on public.kp_historik for each statement execute function kp.log_laast();

alter table public.kp_maerker enable row level security;
alter table public.kp_produkter enable row level security;
alter table public.kp_produkter_slettet enable row level security;
alter table public.kp_historik enable row level security;
revoke all on public.kp_maerker, public.kp_produkter, public.kp_produkter_slettet, public.kp_historik from anon, authenticated;
revoke update, delete, truncate on public.kp_historik from service_role;

-- ------------------------------------------------------------------ hjælpere
create or replace function kp.mit_navn() returns text language sql stable security definer set search_path = '' as $$
  select coalesce(nullif(trim(fornavn || ' ' || efternavn), ''), email) from public.kp_profiler where user_id = nullif(kp.jwt()->>'sub','')::uuid $$;
create or replace function kp.historik(p_omraade text, p_emne text, p_navn text, p_handling text, p_foer jsonb, p_efter jsonb) returns void language sql security definer set search_path = '' as $$
  insert into public.kp_historik (bruger_id, bruger, omraade, emne, emnenavn, handling, foer, efter) values (nullif(kp.jwt()->>'sub','')::uuid, kp.mit_navn(), p_omraade, p_emne, p_navn, p_handling, p_foer, p_efter) $$;
-- Samme regel som hjemmesiden bruger til adresser
create or replace function kp.slug(t text) returns text language sql immutable set search_path = '' as $$
  select trim(both '-' from regexp_replace(regexp_replace(normalize(replace(replace(replace(replace(lower(t), 'æ', 'ae'), 'ø', 'oe'), 'å', 'aa'), '&', 'og'), NFKD), '[\u0300-\u036f]', '', 'g'), '[^a-z0-9]+', '-', 'g')) $$;
create or replace function kp.noegle(p_kategori text, p_maerke text, p_slug text) returns text language sql immutable set search_path = '' as $$
  select case p_kategori when 'ur' then 'ur:' || p_maerke || '-' || p_slug when 'smykke' then 'smykke:' || p_maerke || '/' || p_slug else 'pen:' || p_slug end $$;
create or replace function kp.ledig_slug(p_kategori text, p_maerke text, p_navn text, p_ref text, p_nr bigint) returns text language plpgsql stable security definer set search_path = '' as $$
declare g text := coalesce(nullif(left(kp.slug(p_navn || ' ' || p_ref), 150), ''), 'produkt'); s text := g; i int := 1;
begin
  while exists (select 1 from public.kp_produkter where noegle = kp.noegle(p_kategori, p_maerke, s) and nr is distinct from p_nr) or exists (select 1 from public.kp_produkter_slettet where noegle = kp.noegle(p_kategori, p_maerke, s)) loop i := i + 1; s := g || '-' || i; end loop;
  return s;
end $$;
-- Tom tekst bliver til null, og mellemrum i enderne fjernes
create or replace function kp.ren(v jsonb) returns text language sql immutable set search_path = '' as $$ select nullif(trim(v #>> '{}'), '') $$;
create or replace function kp.rene_billeder(v jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare b jsonb; r jsonb := '[]'; s text;
begin
  if jsonb_typeof(v) <> 'array' or jsonb_array_length(v) > 20 then raise exception 'Der kan højst være 20 billeder på et produkt'; end if;
  for b in select * from jsonb_array_elements(v) loop
    s := b->>'src';
    if s is null or length(s) > 300 or s ~ '\.\.|[?#<>"\\]' or not (s ~ '^/billeder/' or s ~ '^lager/[0-9a-f-]{36}_m_[0-9]{2,5}\.(webp|jpg)$') then raise exception 'Et af billederne kan ikke bruges. Upload det igen'; end if;
    if length(coalesce(b->>'da','')) > 300 or length(coalesce(b->>'en','')) > 300 then raise exception 'Billedbeskrivelsen må højst være 300 tegn'; end if;
    r := r || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('src', s, 'da', kp.ren(b->'da'), 'en', kp.ren(b->'en'))));
  end loop;
  return r;
end $$;

-- ------------------------------------------------------------------ hjertet: alle ændringer af et produkt går gennem denne funktion
-- p_nr null = nyt produkt. p_data må kun indeholde de felter, der skal ændres. Hvert felt kræver sin egen rettighed
create or replace function kp.produkt_gem(p_nr bigint, p_data jsonb, p_version int default null, p_handling text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare g public.kp_produkter; n public.kp_produkter; k text; ny boolean := p_nr is null; foer jsonb := '{}'; efter jsonb := '{}'; a jsonb; b jsonb; h text;
  felter constant text[] := array['kategori','maerke','navn','navn_en','ref','pris','stoerrelse','materiale','urvaerk','vandtaethed','leveres_paa','kollektion','skive','type','tekst_da','tekst_en','billeder','status','synlighed'];
begin
  perform kp.kraev(kp.har('produkter','se'), 'Du har ikke adgang til produkter');
  if jsonb_typeof(p_data) <> 'object' then raise exception 'Der er ingen oplysninger at gemme'; end if;
  for k in select jsonb_object_keys(p_data) loop if not k = any (felter) then raise exception 'Ukendt felt: %', left(k, 40); end if; end loop;
  if ny then
    perform kp.kraev(kp.har('produkter','opret'), 'Du har ikke adgang til at oprette produkter');
    n.status := 'Spørg butikken'; n.synlighed := 'Kladde'; n.billeder := '[]'; n.ref := ''; n.kategori := kp.ren(p_data->'kategori'); n.maerke := kp.ren(p_data->'maerke');
    if not exists (select 1 from public.kp_maerker where kategori = n.kategori and slug = n.maerke) then raise exception 'Vælg kategori og mærke'; end if;
  else
    select * into g from public.kp_produkter where nr = p_nr for update;
    if not found then raise exception 'Produktet findes ikke længere'; end if;
    if p_version is not null and p_version <> g.version then raise exception 'En anden har ændret produktet, mens du havde det åbent. Åbn det igen, og ret så igen'; end if;
    n := g;
    if p_data ? 'kategori' then n.kategori := kp.ren(p_data->'kategori'); end if;
    if p_data ? 'maerke' then n.maerke := kp.ren(p_data->'maerke'); end if;
    if (n.kategori, n.maerke) is distinct from (g.kategori, g.maerke) then
      if g.foerst_offentliggjort is not null then raise exception 'Kategori og mærke kan ikke ændres, når produktet har været offentliggjort, for så skifter adressen. Kopiér produktet i stedet'; end if;
      if not exists (select 1 from public.kp_maerker where kategori = n.kategori and slug = n.maerke) then raise exception 'Mærket findes ikke i den kategori'; end if;
    end if;
  end if;
  if p_data ? 'navn' then n.navn := kp.ren(p_data->'navn'); end if;
  if n.navn is null then raise exception 'Skriv modellens navn'; end if;
  if p_data ? 'navn_en' then n.navn_en := kp.ren(p_data->'navn_en'); end if;
  if p_data ? 'ref' then n.ref := coalesce(kp.ren(p_data->'ref'), ''); end if;
  if p_data ? 'pris' then
    if kp.ren(p_data->'pris') !~ '^[0-9]{1,9}$' then raise exception 'Prisen skal være et helt tal i kroner, fx 24500'; end if;
    n.pris := kp.ren(p_data->'pris')::int;
    if n.pris not between 1 and 100000000 then raise exception 'Prisen skal være mindst 1 krone. Lad feltet være tomt for "Pris på forespørgsel"'; end if;
  end if;
  if p_data ? 'stoerrelse' then n.stoerrelse := kp.ren(p_data->'stoerrelse'); end if;
  if p_data ? 'materiale' then n.materiale := kp.ren(p_data->'materiale'); end if;
  if p_data ? 'urvaerk' then n.urvaerk := kp.ren(p_data->'urvaerk'); end if;
  if p_data ? 'vandtaethed' then n.vandtaethed := kp.ren(p_data->'vandtaethed'); end if;
  if p_data ? 'leveres_paa' then n.leveres_paa := kp.ren(p_data->'leveres_paa'); if n.leveres_paa not in ('Rem','Lænke') then raise exception '"Leveres på" skal være Rem eller Lænke'; end if; end if;
  if p_data ? 'kollektion' then n.kollektion := kp.ren(p_data->'kollektion'); end if;
  if p_data ? 'skive' then n.skive := kp.ren(p_data->'skive'); end if;
  if p_data ? 'type' then n.type := kp.ren(p_data->'type'); if n.type not in ('Ringe','Øreringe','Halskæder','Armbånd','Manchetknapper','Andet') then raise exception 'Typen skal være Ringe, Øreringe, Halskæder, Armbånd, Manchetknapper eller Andet'; end if; end if;
  if n.kategori = 'smykke' and n.type is null then n.type := 'Andet'; end if;
  if p_data ? 'tekst_da' then n.tekst_da := kp.ren(p_data->'tekst_da'); end if;
  if p_data ? 'tekst_en' then n.tekst_en := kp.ren(p_data->'tekst_en'); end if;
  if p_data ? 'billeder' then n.billeder := kp.rene_billeder(p_data->'billeder'); end if;
  if p_data ? 'status' then n.status := kp.ren(p_data->'status'); if n.status is null or n.status not in ('I butikken','Kan skaffes','Spørg butikken','Udgået') then raise exception 'Status skal være I butikken, Kan skaffes, Spørg butikken eller Udgået'; end if; end if;
  if p_data ? 'synlighed' then n.synlighed := kp.ren(p_data->'synlighed'); if n.synlighed is null or n.synlighed not in ('Kladde','Offentliggjort','Arkiveret') then raise exception 'Synlighed skal være Kladde, Offentliggjort eller Arkiveret'; end if; end if;
  if length(n.navn) > 200 or length(n.navn_en) > 200 then raise exception 'Navnet må højst være 200 tegn'; end if;
  if length(n.ref) > 80 then raise exception 'Referencen må højst være 80 tegn'; end if;
  if length(n.tekst_da) > 4000 or length(n.tekst_en) > 4000 then raise exception 'Beskrivelsen må højst være 4.000 tegn'; end if;
  if length(n.stoerrelse) > 60 or length(n.vandtaethed) > 60 or length(n.materiale) > 120 or length(n.urvaerk) > 160 or length(n.kollektion) > 120 or length(n.skive) > 120 then raise exception 'Et af felterne er for langt'; end if;

  -- Hvad er ændret, og må brugeren det?
  a := case when ny then jsonb_build_object('status', 'Spørg butikken', 'synlighed', 'Kladde', 'billeder', '[]'::jsonb, 'ref', '') else to_jsonb(g) end; b := to_jsonb(n);
  foreach k in array felter loop
    if nullif(a->k, 'null') is distinct from nullif(b->k, 'null') then foer := foer || jsonb_build_object(k, a->k); efter := efter || jsonb_build_object(k, b->k); end if;
  end loop;
  if efter = '{}' and not ny then return jsonb_build_object('nr', g.nr, 'version', g.version, 'foer', foer, 'efter', efter); end if;
  if efter ? 'pris' then perform kp.kraev(kp.har('priser','rediger'), 'Du har ikke adgang til at ændre priser'); end if;
  if efter ? 'status' then perform kp.kraev(kp.har('produktstatus','rediger'), 'Du har ikke adgang til at ændre status'); end if;
  if efter ? 'tekst_da' or efter ? 'tekst_en' then perform kp.kraev(kp.har('produkttekster','rediger'), 'Du har ikke adgang til at ændre produkttekster'); end if;
  if efter ? 'billeder' then perform kp.kraev(kp.har('billeder','rediger'), 'Du har ikke adgang til at ændre billeder'); end if;
  if efter ? 'synlighed' then perform kp.kraev(kp.har('produkter','offentliggoer'), 'Du har ikke adgang til at offentliggøre, skjule eller arkivere produkter'); end if;
  if not ny and efter ?| array['kategori','maerke','navn','navn_en','ref','stoerrelse','materiale','urvaerk','vandtaethed','leveres_paa','kollektion','skive','type'] then perform kp.kraev(kp.har('produkter','rediger'), 'Du har ikke adgang til at ændre produkter'); end if;

  -- Adressen følger navnet, indtil produktet bliver offentliggjort første gang. Derefter ligger den fast
  if ny or (g.foerst_offentliggjort is null and efter ?| array['navn','ref','kategori','maerke']) then
    perform pg_advisory_xact_lock(18870102);
    n.slug := kp.ledig_slug(n.kategori, n.maerke, n.navn, n.ref, p_nr); n.noegle := kp.noegle(n.kategori, n.maerke, n.slug);
  end if;
  if n.synlighed = 'Offentliggjort' then n.foerst_offentliggjort := coalesce(n.foerst_offentliggjort, now()); end if;
  if ny then
    insert into public.kp_produkter (noegle, slug, kategori, maerke, navn, navn_en, ref, pris, stoerrelse, materiale, urvaerk, vandtaethed, leveres_paa, kollektion, skive, type, tekst_da, tekst_en, billeder, status, synlighed, foerst_offentliggjort)
    values (n.noegle, n.slug, n.kategori, n.maerke, n.navn, n.navn_en, n.ref, n.pris, n.stoerrelse, n.materiale, n.urvaerk, n.vandtaethed, n.leveres_paa, n.kollektion, n.skive, n.type, n.tekst_da, n.tekst_en, n.billeder, n.status, n.synlighed, n.foerst_offentliggjort)
    returning * into n;
  else
    update public.kp_produkter set noegle = n.noegle, slug = n.slug, kategori = n.kategori, maerke = n.maerke, navn = n.navn, navn_en = n.navn_en, ref = n.ref, pris = n.pris, stoerrelse = n.stoerrelse, materiale = n.materiale, urvaerk = n.urvaerk, vandtaethed = n.vandtaethed,
      leveres_paa = n.leveres_paa, kollektion = n.kollektion, skive = n.skive, type = n.type, tekst_da = n.tekst_da, tekst_en = n.tekst_en, billeder = n.billeder, status = n.status, synlighed = n.synlighed, foerst_offentliggjort = n.foerst_offentliggjort,
      aendret = true, opdateret = now(), version = version + 1 where nr = p_nr returning * into n;
  end if;
  h := coalesce(p_handling, case when ny then 'oprettet' when efter->>'synlighed' = 'Offentliggjort' then 'offentliggjort' when efter->>'synlighed' = 'Arkiveret' then 'arkiveret'
    when foer->>'synlighed' = 'Arkiveret' then 'gendannet' when efter->>'synlighed' = 'Kladde' then 'skjult' else 'rettet' end);
  perform kp.historik('produkter', n.nr::text, n.navn || case when n.ref = '' then '' else ' ' || n.ref end, h, foer, efter);
  return jsonb_build_object('nr', n.nr, 'version', n.version, 'foer', foer, 'efter', efter);
end $$;

-- ------------------------------------------------------------------ admin
create or replace function kp.uden_pris(p jsonb) returns jsonb language sql stable set search_path = '' as $$ select case when kp.har('priser','se') then p else p - 'pris' end $$;
create or replace function public.adm_produkt_gem(p_nr bigint, p_data jsonb, p_version int default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb := kp.produkt_gem(p_nr, p_data, p_version);
begin return jsonb_build_object('nr', r->'nr', 'version', r->'version'); end $$;

create or replace function kp.produkt_liste(p jsonb) returns setof public.kp_produkter language sql stable security definer set search_path = '' as $$
  select x.* from public.kp_produkter x join public.kp_maerker m on m.kategori = x.kategori and m.slug = x.maerke
  where (kp.ren(p->'kategori') is null or x.kategori = p->>'kategori') and (kp.ren(p->'maerke') is null or x.maerke = p->>'maerke') and (kp.ren(p->'status') is null or x.status = p->>'status')
    and case when kp.ren(p->'synlighed') is null then x.synlighed <> 'Arkiveret' when p->>'synlighed' = 'alle' then true else x.synlighed = p->>'synlighed' end
    and case p->>'mangler' when 'billede' then x.billeder = '[]' when 'pris' then x.pris is null and kp.har('priser','se') when 'noget' then x.billeder = '[]' or (x.pris is null and kp.har('priser','se'))
        when 'gennemgang' then x.gennemgaaet is null or x.gennemgaaet <= now() - interval '90 days' else true end
    and (kp.ren(p->'q') is null or not exists (select 1 from unnest(string_to_array(regexp_replace(lower(left(p->>'q', 100)), '\s+', ' ', 'g'), ' ')) o
        where o <> '' and strpos(lower(m.navn || ' ' || x.navn || ' ' || coalesce(x.navn_en, '') || ' ' || x.ref), o) = 0))
  order by case when p->>'sorter' = 'pris_op' and kp.har('priser','se') then x.pris end asc nulls last, case when p->>'sorter' = 'pris_ned' and kp.har('priser','se') then x.pris end desc nulls last,
    case when p->>'sorter' = 'maerke' then lower(m.navn) end, case when p->>'sorter' = 'maerke' then lower(x.navn) end,
    case when p->>'sorter' = 'gennemgaaet' or p->>'mangler' = 'gennemgang' then coalesce(x.gennemgaaet, '-infinity') end, x.oprettet desc, x.raekke, x.nr desc $$;
create or replace function public.adm_produkter(p jsonb default '{}') returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare s int := greatest(coalesce(nullif(regexp_replace(coalesce(p->>'side',''), '\D', '', 'g'), '')::int, 1), 1); r jsonb;
begin
  perform kp.kraev(kp.har('produkter','se'), 'Du har ikke adgang til produkter');
  with a as materialized (select x.*, row_number() over () i from kp.produkt_liste(p) x)
  select jsonb_build_object('antal', (select count(*) from a), 'alle', (select count(*) from public.kp_produkter where synlighed <> 'Arkiveret'), 'numre', (select coalesce(jsonb_agg(nr order by i), '[]') from a), 'maaPris', kp.har('priser','se'),
    'maerker', (select jsonb_agg(jsonb_build_object('kategori', kategori, 'slug', slug, 'navn', navn) order by navn) from public.kp_maerker),
    'produkter', (select coalesce(jsonb_agg(kp.uden_pris(jsonb_build_object('nr', a.nr, 'noegle', a.noegle, 'kategori', a.kategori, 'maerke', m.navn, 'navn', a.navn, 'ref', a.ref, 'pris', a.pris, 'billede', a.billeder->0->>'src', 'status', a.status, 'synlighed', a.synlighed,
        'gennemgaaet', a.gennemgaaet, 'af', case when kp.rolle() <> 'gaest' then a.gennemgaaet_af end)) order by a.i), '[]') from a join public.kp_maerker m on m.kategori = a.kategori and m.slug = a.maerke where a.i > (s - 1) * 50 and a.i <= s * 50)) into r;
  return r;
end $$;
create or replace function public.adm_produkt(p_nr bigint) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare x public.kp_produkter; pr boolean := kp.har('priser','se');
begin
  perform kp.kraev(kp.har('produkter','se'), 'Du har ikke adgang til produkter');
  select * into x from public.kp_produkter where nr = p_nr;
  if not found then return null; end if;
  return jsonb_build_object('produkt', kp.uden_pris(to_jsonb(x) - 'gennemgaaet_af' || case when kp.rolle() <> 'gaest' then jsonb_build_object('gennemgaaet_af', x.gennemgaaet_af) else '{}' end), 'maerkenavn', (select navn from public.kp_maerker where kategori = x.kategori and slug = x.maerke),
    'maerker', (select jsonb_agg(jsonb_build_object('kategori', kategori, 'slug', slug, 'navn', navn) order by navn) from public.kp_maerker), 'iFokus', kp.indstilling('i_fokus') #>> '{}' = x.noegle,
    'historik', case when kp.rolle() <> 'gaest' then (select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'tid', h.tid, 'bruger', h.bruger, 'handling', h.handling, 'foer', kp.uden_pris(h.foer), 'efter', kp.uden_pris(h.efter)) order by h.id desc), '[]')
      from (select * from public.kp_historik where omraade = 'produkter' and emne = p_nr::text and (pr or coalesce(efter, '{}') - 'pris' <> '{}' or efter is null) order by id desc limit 100) h) end);
end $$;
create or replace function public.adm_produkt_dublet(p_ref text, p_nr bigint default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform kp.kraev(kp.har('produkter','se'), 'Du har ikke adgang til produkter');
  return (select coalesce(jsonb_agg(jsonb_build_object('nr', x.nr, 'navn', m.navn || ' ' || x.navn, 'synlighed', x.synlighed)), '[]') from (select * from public.kp_produkter where trim(coalesce(p_ref,'')) <> '' and lower(ref) = lower(trim(p_ref)) and nr is distinct from p_nr limit 5) x join public.kp_maerker m on m.kategori = x.kategori and m.slug = x.maerke);
end $$;
create or replace function public.adm_produkt_kopier(p_nr bigint) returns bigint language plpgsql security definer set search_path = '' as $$
declare x public.kp_produkter; r jsonb; d jsonb;
begin
  perform kp.kraev(kp.har('produkter','opret'), 'Du har ikke adgang til at oprette produkter');
  select * into x from public.kp_produkter where nr = p_nr; if not found then raise exception 'Produktet findes ikke længere'; end if;
  d := (select jsonb_object_agg(k, v) from jsonb_each(to_jsonb(x)) e(k, v) where v <> 'null' and k = any (array['kategori','maerke','navn_en','stoerrelse','materiale','urvaerk','vandtaethed','leveres_paa','kollektion','skive','type']
    || case when kp.har('priser','rediger') then array['pris'] else '{}' end || case when kp.har('produkttekster','rediger') then array['tekst_da','tekst_en'] else '{}' end || case when kp.har('billeder','rediger') then array['billeder'] else '{}' end)) || jsonb_build_object('navn', left(x.navn, 190) || ' (kopi)');
  r := kp.produkt_gem(null, d, null, 'oprettet som kopi'); return (r->>'nr')::bigint;
end $$;
-- Flere produkter på én gang: status, synlighed eller gennemgået
create or replace function public.adm_produkter_flere(p_numre jsonb, p_handling text, p_vaerdi text default null) returns int language plpgsql security definer set search_path = '' as $$
declare i bigint; n int := 0; x public.kp_produkter;
begin
  if jsonb_typeof(p_numre) <> 'array' or jsonb_array_length(p_numre) not between 1 and 2000 then raise exception 'Vælg mindst ét produkt'; end if;
  if p_handling = 'gennemgaaet' then perform kp.kraev(kp.har('produktstatus','rediger'), 'Du har ikke adgang til at markere produkter som gennemgået');
  elsif p_handling not in ('status','synlighed') then raise exception 'Ukendt handling'; end if;
  for i in select distinct v::bigint from jsonb_array_elements_text(p_numre) v order by 1 loop
    if p_handling = 'gennemgaaet' then
      select * into x from public.kp_produkter where nr = i for update; if not found then continue; end if;
      update public.kp_produkter set gennemgaaet = now(), gennemgaaet_af = kp.mit_navn() where nr = i;
      perform kp.historik('produkter', i::text, x.navn || ' ' || x.ref, 'gennemgået', jsonb_build_object('gennemgaaet', x.gennemgaaet), jsonb_build_object('gennemgaaet', now())); n := n + 1;
    else if (kp.produkt_gem(i, jsonb_build_object(p_handling, p_vaerdi)))->'efter' <> '{}' then n := n + 1; end if; end if;
  end loop;
  return n;
end $$;
-- Priserne på de valgte produkter til forhåndsvisningen
create or replace function public.adm_produkt_priser(p_numre jsonb) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform kp.kraev(kp.har('priser','rediger'), 'Du har ikke adgang til at ændre priser');
  return (select coalesce(jsonb_agg(jsonb_build_object('nr', x.nr, 'navn', m.navn || ' ' || x.navn, 'ref', x.ref, 'pris', x.pris) order by m.navn, x.navn, x.nr), '[]') from public.kp_produkter x join public.kp_maerker m on m.kategori = x.kategori and m.slug = x.maerke
    where x.nr in (select v::bigint from jsonb_array_elements_text(p_numre) v));
end $$;
-- Priser på flere produkter: hver linje har prisen fra forhåndsvisningen med, så intet ændres, hvis en anden har rettet imens
create or replace function public.adm_priser_flere(p_linjer jsonb) returns int language plpgsql security definer set search_path = '' as $$
declare l jsonb; n int := 0; p int;
begin
  perform kp.kraev(kp.har('priser','rediger'), 'Du har ikke adgang til at ændre priser');
  if jsonb_typeof(p_linjer) <> 'array' or jsonb_array_length(p_linjer) not between 1 and 2000 then raise exception 'Vælg mindst ét produkt'; end if;
  for l in select * from jsonb_array_elements(p_linjer) loop
    select pris into p from public.kp_produkter where nr = (l->>'nr')::bigint for update;
    if not found or p is distinct from (l->>'foer')::int then raise exception 'En pris er ændret af en anden siden forhåndsvisningen. Intet er gemt. Lav forhåndsvisningen igen'; end if;
    if (kp.produkt_gem((l->>'nr')::bigint, jsonb_build_object('pris', l->'efter')))->'efter' <> '{}' then n := n + 1; end if;
  end loop;
  return n;
end $$;
create or replace function public.adm_produkt_slet(p_nr bigint) returns void language plpgsql security definer set search_path = '' as $$
declare x public.kp_produkter;
begin
  perform kp.kraev(kp.fuld(), 'Kun CEO og Digital Arkitekt kan slette produkter permanent'); perform kp.kraev_frisk();
  select * into x from public.kp_produkter where nr = p_nr for update; if not found then raise exception 'Produktet findes ikke længere'; end if;
  if x.synlighed <> 'Arkiveret' then raise exception 'Arkivér produktet, før du sletter det'; end if;
  delete from public.kp_produkter where nr = p_nr;
  if x.foerst_offentliggjort is not null then insert into public.kp_produkter_slettet (noegle) values (x.noegle) on conflict do nothing; end if;
  perform kp.historik('produkter', p_nr::text, x.navn || ' ' || x.ref, 'slettet permanent', to_jsonb(x), null);
  perform kp.skriv('produkt slettet permanent', 'produkter', jsonb_build_object('produkt', x.noegle));
end $$;
create or replace function public.adm_fokus(p_nr bigint) returns void language plpgsql security definer set search_path = '' as $$
declare x public.kp_produkter; f text := kp.indstilling('i_fokus') #>> '{}';
begin
  perform kp.kraev(kp.har('i_fokus','rediger') and kp.har('i_fokus','offentliggoer'), 'Du har ikke adgang til at vælge produktet i fokus');
  select * into x from public.kp_produkter where nr = p_nr; if not found then raise exception 'Produktet findes ikke længere'; end if;
  if x.synlighed <> 'Offentliggjort' or x.billeder = '[]' then raise exception 'Produktet i fokus skal være offentliggjort og have et billede'; end if;
  perform kp.saet('i_fokus', to_jsonb(x.noegle));
  perform kp.historik('i_fokus', 'forside', x.navn || ' ' || x.ref, 'valgt til I fokus', jsonb_build_object('i_fokus', f), jsonb_build_object('i_fokus', x.noegle));
end $$;

-- ------------------------------------------------------------------ import og eksport
-- Forhåndsvisningen kører den rigtige import og ruller den tilbage, så den viser præcis det, der vil ske
create or replace function public.adm_produkter_import(p_linjer jsonb, p_udfoer boolean default false, p_facit text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare l jsonb; d jsonb; r jsonb; ud jsonb := '[]'; x public.kp_produkter; antal int; navn text; f text;
begin
  perform kp.kraev(kp.har('import_eksport','opret'), 'Du har ikke adgang til at importere produkter');
  if jsonb_typeof(p_linjer) <> 'array' or jsonb_array_length(p_linjer) not between 1 and 200 then raise exception 'Filen er tom eller for stor'; end if;
  begin
    for l in select * from jsonb_array_elements(p_linjer) loop
      navn := concat_ws(' ', l#>>'{data,navn}', l#>>'{data,ref}');
      begin
        d := coalesce(l->'data', '{}'); x := null;
        if kp.ren(l->'id') is not null then
          select * into x from public.kp_produkter where noegle = kp.ren(l->'id'); if not found then raise exception 'Id''et findes ikke. Slet det for at oprette et nyt produkt'; end if;
        elsif kp.ren(d->'ref') is not null and kp.ren(d->'maerke') is not null then
          select count(*) into antal from public.kp_produkter where lower(ref) = lower(kp.ren(d->'ref')) and maerke = d->>'maerke' and (kp.ren(d->'kategori') is null or kategori = d->>'kategori');
          if antal > 1 then raise exception 'Flere produkter har den reference. Brug Id for at vælge det rigtige'; end if;
          select * into x from public.kp_produkter where lower(ref) = lower(kp.ren(d->'ref')) and maerke = d->>'maerke' and (kp.ren(d->'kategori') is null or kategori = d->>'kategori');
        end if;
        if x.nr is not null then navn := x.navn || ' ' || x.ref; end if;
        r := kp.produkt_gem(x.nr, d, null, case when x.nr is null then 'oprettet ved import' else 'rettet ved import' end);
        ud := ud || jsonb_build_array(jsonb_build_object('linje', l->'linje', 'navn', trim(navn), 'ny', x.nr is null, 'foer', kp.uden_pris(r->'foer'), 'efter', kp.uden_pris(r->'efter')));
      exception when raise_exception or insufficient_privilege or check_violation or unique_violation or invalid_text_representation or numeric_value_out_of_range then
        ud := ud || jsonb_build_array(jsonb_build_object('linje', l->'linje', 'navn', trim(navn), 'fejl', case when sqlstate in ('P0001','42501') then sqlerrm else 'En værdi i linjen er ugyldig' end));
      end;
    end loop;
    f := md5(ud::text);
    if p_udfoer and p_facit is distinct from f then raise exception 'KP_AENDRET' using errcode = 'KP002'; end if;
    if not p_udfoer then raise exception 'KP_RUL_TILBAGE' using errcode = 'KP001'; end if;
  exception when sqlstate 'KP001' then null;
    when sqlstate 'KP002' then raise exception 'Produkterne er ændret siden forhåndsvisningen. Intet fra denne del er importeret. Kontrollér filen igen';
  end;
  return jsonb_build_object('linjer', ud, 'facit', f);
end $$;
create or replace function public.adm_produkter_eksport(p jsonb default '{}') returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  perform kp.kraev(kp.har('import_eksport','eksporter') and kp.har('produkter','se'), 'Du har ikke adgang til at eksportere produkter');
  select coalesce(jsonb_agg(kp.uden_pris(to_jsonb(x) - 'gennemgaaet_af' - 'version' - 'aendret' - 'raekke' - 'gl_id') || jsonb_build_object('maerkenavn', m.navn) order by x.i), '[]') into r from (select y.*, row_number() over () i from kp.produkt_liste(p) y) x join public.kp_maerker m on m.kategori = x.kategori and m.slug = x.maerke;
  perform kp.skriv('produkter eksporteret', 'eksport', jsonb_build_object('antal', jsonb_array_length(r)));
  return r;
end $$;

-- ------------------------------------------------------------------ forsiden i admin: tallene kommer nu fra databasen
create or replace function public.adm_overblik() returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare i text := kp.idag()::text; uge text := (kp.idag() + 7)::text;
  bk boolean := kp.har('bookinger_salg','se') or kp.har('bookinger_service','se');
  he boolean := kp.har('henvendelser_salg','se') or kp.har('henvendelser_service','se');
begin
  if kp.rolle() is null then raise exception 'Du har ikke adgang' using errcode = '42501'; end if;
  return jsonb_build_object(
    'bookinger', case when bk then (select jsonb_build_object(
        'idag', count(*) filter (where h.date = i and h.status <> 'Aflyst'),
        'uge', count(*) filter (where h.date > i and h.date <= uge and h.status <> 'Aflyst'),
        'nye', count(*) filter (where h.status = 'Ny')) from public.henvendelser h where h.mode = 'Booking') end,
    'henvendelser', case when he then (select jsonb_build_object('nye', count(*)) from public.henvendelser h where h.mode <> 'Booking' and h.status = 'Ny') end,
    'idag', case when bk then (select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'tid', replace(h.time, '.', ':'), 'fornavn', split_part(trim(h.name), ' ', 1), 'formaal', h.purpose, 'status', h.status)
        order by replace(h.time, '.', ':'), h.created_at), '[]'::jsonb) from public.henvendelser h where h.mode = 'Booking' and h.date = i and h.status <> 'Aflyst') end,
    'produkter', case when kp.har('produkter','se') then public.adm_produkt_tal() end,
    'fejl', case when kp.fuld() then (select count(*) from public.kp_fejl f where f.tid > now() - interval '24 hours') end);
end $$;
create or replace function public.adm_produkt_tal() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform kp.kraev(kp.har('produkter','se'), 'Du har ikke adgang til produkter');
  return jsonb_build_object('medPris', kp.har('priser','se'), 'mangler', (select count(*) from kp.produkt_liste('{"mangler":"noget"}')), 'gennemgang', (select count(*) from kp.produkt_liste('{"mangler":"gennemgang"}')));
end $$;
drop function if exists public.adm_produkt_gennemgaaet(text);

-- ------------------------------------------------------------------ den offentlige side: kun offentliggjorte produkter, og kun dem, der er ændret siden flytningen
create or replace function public.pub_katalog() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('flyttet', kp.indstilling('produkter_flyttet') is not null,
    'produkter', (select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('noegle', noegle, 'slug', slug, 'kategori', kategori, 'maerke', maerke, 'navn', navn, 'navn_en', navn_en, 'ref', ref, 'pris', pris, 'stoerrelse', stoerrelse, 'materiale', materiale, 'urvaerk', urvaerk, 'vandtaethed', vandtaethed,
        'leveres_paa', leveres_paa, 'kollektion', kollektion, 'skive', skive, 'type', type, 'tekst_da', tekst_da, 'tekst_en', tekst_en, 'billeder', billeder, 'status', status, 'gl_id', gl_id)) order by raekke, nr), '[]') from public.kp_produkter where aendret and synlighed = 'Offentliggjort'),
    'skjult', (select coalesce(jsonb_agg(noegle), '[]') from (select noegle from public.kp_produkter where synlighed <> 'Offentliggjort' and foerst_offentliggjort is not null union select noegle from public.kp_produkter_slettet) s),
    'fokus', kp.indstilling('i_fokus')) $$;
-- Flytter produkterne fra sidens tekstfiler til databasen. Virker kun én gang, og kun når tabellen er tom
create or replace function public.srv_produkter_start(p_produkter jsonb) returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform pg_advisory_xact_lock(18870103);
  if kp.indstilling('produkter_flyttet') is not null or exists (select 1 from public.kp_produkter) then return 0; end if;
  insert into public.kp_produkter (noegle, slug, kategori, maerke, navn, navn_en, ref, pris, stoerrelse, materiale, urvaerk, vandtaethed, leveres_paa, kollektion, skive, type, billeder, gl_id, raekke, status, synlighed, foerst_offentliggjort, aendret, gennemgaaet)
  select x.noegle, x.slug, x.kategori, x.maerke, x.navn, x.navn_en, coalesce(x.ref, ''), x.pris, x.stoerrelse, x.materiale, x.urvaerk, x.vandtaethed, x.leveres_paa, x.kollektion, x.skive, x.type, coalesce(x.billeder, '[]'), x.gl_id, x.raekke, 'Spørg butikken', 'Offentliggjort', now(), false,
    (select gennemgaaet from public.kp_produkt_gennemgang where produkt_id = x.noegle)
  from jsonb_to_recordset(p_produkter) x(noegle text, slug text, kategori text, maerke text, navn text, navn_en text, ref text, pris int, stoerrelse text, materiale text, urvaerk text, vandtaethed text, leveres_paa text, kollektion text, skive text, type text, billeder jsonb, gl_id text, raekke int) order by x.raekke;
  get diagnostics n = row_count;
  perform kp.saet('produkter_flyttet', jsonb_build_object('antal', n, 'tid', now()));
  insert into public.kp_historik (bruger, omraade, emne, emnenavn, handling, efter) values ('Hjemmesiden', 'produkter', 'alle', 'Alle produkter', 'flyttet til databasen', jsonb_build_object('antal', n));
  return n;
end $$;

-- ------------------------------------------------------------------ billedlager: "produkter" kan ses på siden, "originaler" kan kun hentes af brugere med adgang til billeder
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('produkter', 'produkter', true, 15728640, array['image/webp','image/jpeg']), ('originaler', 'originaler', false, 15728640, array['image/webp','image/jpeg','image/png'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "KP billeder: upload" on storage.objects;
create policy "KP billeder: upload" on storage.objects for insert to authenticated with check (bucket_id in ('produkter','originaler') and (select kp.har('billeder','opret')));
drop policy if exists "KP originaler: se" on storage.objects;
create policy "KP originaler: se" on storage.objects for select to authenticated using (bucket_id in ('produkter','originaler') and (select kp.har('billeder','se')));

-- ------------------------------------------------------------------ hvem må kalde hvad
do $$ declare f record; begin
  for f in select p.oid::regprocedure sig, p.proname, n.nspname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where (n.nspname = 'public' and (p.proname like 'adm\_produkt%' or p.proname in ('adm_priser_flere','adm_fokus','adm_overblik','pub_katalog','srv_produkter_start')))
              or (n.nspname = 'kp' and p.proname in ('mit_navn','historik','slug','noegle','ledig_slug','ren','rene_billeder','produkt_gem','uden_pris','produkt_liste')) loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname like 'adm\_%' then execute format('grant execute on function %s to authenticated', f.sig);
    elsif f.proname like 'srv\_%' then execute format('grant execute on function %s to service_role', f.sig);
    elsif f.proname like 'pub\_%' then execute format('grant execute on function %s to anon, authenticated, service_role', f.sig); end if;
  end loop; end $$;
notify pgrst, 'reload schema';
