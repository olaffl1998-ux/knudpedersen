-- Hurtigere opslag. Samme svar og samme rettigheder som før: en rettighed slås op én gang pr. opslag i stedet for én gang pr. række
CREATE OR REPLACE FUNCTION kp.produkt_liste(p jsonb)
 RETURNS SETOF kp_produkter
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select x.* from public.kp_produkter x join public.kp_maerker m on m.kategori = x.kategori and m.slug = x.maerke
  where (kp.ren(p->'kategori') is null or x.kategori = p->>'kategori') and (kp.ren(p->'maerke') is null or x.maerke = p->>'maerke') and (kp.ren(p->'status') is null or x.status = p->>'status')
    and case when kp.ren(p->'synlighed') is null then x.synlighed <> 'Arkiveret' when p->>'synlighed' = 'alle' then true else x.synlighed = p->>'synlighed' end
    and case p->>'mangler' when 'billede' then x.billeder = '[]' when 'pris' then x.pris is null and (select kp.har('priser','se')) when 'noget' then x.billeder = '[]' or (x.pris is null and (select kp.har('priser','se')))
        when 'gennemgang' then x.gennemgaaet is null or x.gennemgaaet <= now() - interval '90 days' else true end
    and (kp.ren(p->'q') is null or not exists (select 1 from unnest(string_to_array(regexp_replace(lower(left(p->>'q', 100)), '\s+', ' ', 'g'), ' ')) o
        where o <> '' and strpos(lower(m.navn || ' ' || x.navn || ' ' || coalesce(x.navn_en, '') || ' ' || x.ref), o) = 0))
  order by case when p->>'sorter' = 'pris_op' and (select kp.har('priser','se')) then x.pris end asc nulls last, case when p->>'sorter' = 'pris_ned' and (select kp.har('priser','se')) then x.pris end desc nulls last,
    case when p->>'sorter' = 'maerke' then lower(m.navn) end, case when p->>'sorter' = 'maerke' then lower(x.navn) end,
    case when p->>'sorter' = 'gennemgaaet' or p->>'mangler' = 'gennemgang' then coalesce(x.gennemgaaet, '-infinity') end, x.oprettet desc, x.raekke, x.nr desc $function$;
CREATE OR REPLACE FUNCTION public.adm_produkter(p jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s int := greatest(coalesce(nullif(regexp_replace(coalesce(p->>'side',''), '\D', '', 'g'), '')::int, 1), 1); r jsonb; pr boolean := kp.har('priser','se'); gaest boolean := kp.rolle() = 'gaest';
begin
  perform kp.kraev(kp.har('produkter','se'), 'Du har ikke adgang til produkter');
  with a as materialized (select x.*, row_number() over () i from kp.produkt_liste(p) x)
  select jsonb_build_object('antal', (select count(*) from a), 'alle', (select count(*) from public.kp_produkter where synlighed <> 'Arkiveret'), 'numre', (select coalesce(jsonb_agg(nr order by i), '[]') from a), 'maaPris', pr,
    'maerker', (select jsonb_agg(jsonb_build_object('kategori', kategori, 'slug', slug, 'navn', navn) order by navn) from public.kp_maerker),
    'produkter', (select coalesce(jsonb_agg(jsonb_build_object('nr', a.nr, 'noegle', a.noegle, 'kategori', a.kategori, 'maerke', m.navn, 'navn', a.navn, 'ref', a.ref, 'pris', a.pris, 'billede', a.billeder->0->>'src', 'status', a.status, 'synlighed', a.synlighed,
        'gennemgaaet', a.gennemgaaet, 'af', case when not gaest then a.gennemgaaet_af end) - case when pr then '' else 'pris' end order by a.i), '[]') from a join public.kp_maerker m on m.kategori = a.kategori and m.slug = a.maerke where a.i > (s - 1) * 50 and a.i <= s * 50)) into r;
  return r;
end $function$;
CREATE OR REPLACE FUNCTION public.adm_produkter_eksport(p jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r jsonb; pr boolean := kp.har('priser','se');
begin
  perform kp.kraev(kp.har('import_eksport','eksporter') and kp.har('produkter','se'), 'Du har ikke adgang til at eksportere produkter');
  select coalesce(jsonb_agg((to_jsonb(x) - case when pr then '' else 'pris' end - 'gennemgaaet_af' - 'version' - 'aendret' - 'raekke' - 'gl_id') || jsonb_build_object('maerkenavn', m.navn) order by x.i), '[]') into r from (select y.*, row_number() over () i from kp.produkt_liste(p) y) x join public.kp_maerker m on m.kategori = x.kategori and m.slug = x.maerke;
  perform kp.skriv('produkter eksporteret', 'eksport', jsonb_build_object('antal', jsonb_array_length(r)));
  return r;
end $function$;
CREATE OR REPLACE FUNCTION public.adm_overblik()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare i text := kp.idag()::text; uge text := (kp.idag() + 7)::text;
  bk boolean := kp.har('bookinger_salg','se') or kp.har('bookinger_service','se'); he boolean := kp.har('henvendelser_salg','se') or kp.har('henvendelser_service','se');
begin
  if kp.rolle() is null then raise exception 'Du har ikke adgang' using errcode = '42501'; end if;
  return jsonb_build_object(
    'bookinger', case when bk then (select jsonb_build_object('idag', count(*) filter (where h.date = i and h.status <> 'Aflyst'), 'uge', count(*) filter (where h.date > i and h.date <= uge and h.status <> 'Aflyst'), 'nye', count(*) filter (where h.status = 'Ny'))
      from public.henvendelser h where h.mode = 'Booking' and case kp.omraade('Booking', h.purpose) when 'bookinger_service' then (select kp.har('bookinger_service','se')) else (select kp.har('bookinger_salg','se')) end) end,
    'henvendelser', case when he then (select jsonb_build_object('nye', count(*) filter (where h.status = 'Ny'), 'gamle', count(*) filter (where h.status in ('Ny','I gang') and h.created_at < now() - interval '24 hours'))
      from public.henvendelser h where h.mode = 'Besked' and case kp.omraade('Besked', h.purpose) when 'henvendelser_service' then (select kp.har('henvendelser_service','se')) else (select kp.har('henvendelser_salg','se')) end) end,
    'idag', case when bk then (select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'tid', h.time, 'fornavn', split_part(trim(h.name), ' ', 1), 'formaal', h.purpose, 'status', h.status) order by h.time, h.created_at), '[]'::jsonb)
      from public.henvendelser h where h.mode = 'Booking' and h.date = i and h.status <> 'Aflyst' and case kp.omraade('Booking', h.purpose) when 'bookinger_service' then (select kp.har('bookinger_service','se')) else (select kp.har('bookinger_salg','se')) end) end,
    'produkter', case when kp.har('produkter','se') then public.adm_produkt_tal() end,
    'fejl', case when kp.fuld() then (select count(*) from public.kp_fejl f where f.tid > now() - interval '24 hours') end);
end $function$;
CREATE OR REPLACE FUNCTION public.adm_bookinger(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare fra text := nullif(p->>'fra',''); til text := nullif(p->>'til',''); s text := nullif(p->>'status',''); q text := lower(trim(coalesce(p->>'q',''))); cifre text := regexp_replace(coalesce(p->>'q',''), '\D', '', 'g');
  a text := nullif(p->>'ansvarlig',''); sd int := greatest(coalesce((p->>'side')::int, 1), 1); r jsonb; ned boolean := coalesce((p->>'nyeste')::boolean, false);
begin
  perform kp.kraev(kp.har('bookinger_salg','se') or kp.har('bookinger_service','se'), 'Du har ikke adgang til bookinger');
  with maa as (select h.* from public.henvendelser h where h.mode = 'Booking' and case kp.omraade('Booking', h.purpose) when 'bookinger_service' then (select kp.har('bookinger_service','se')) else (select kp.har('bookinger_salg','se')) end),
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
end $function$;
CREATE OR REPLACE FUNCTION public.adm_henvendelser(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid := nullif(kp.jwt()->>'sub','')::uuid; s text := nullif(p->>'status',''); a text := nullif(p->>'ansvarlig',''); q text := lower(trim(coalesce(p->>'q',''))); cifre text := regexp_replace(coalesce(p->>'q',''), '\D', '', 'g'); sd int := greatest(coalesce((p->>'side')::int, 1), 1); r jsonb;
begin
  perform kp.kraev(kp.har('henvendelser_salg','se') or kp.har('henvendelser_service','se'), 'Du har ikke adgang til henvendelser');
  with maa as (select h.*, h.status in ('Ny','I gang') and h.created_at < now() - interval '24 hours' gammel from public.henvendelser h where h.mode = 'Besked' and case kp.omraade('Besked', h.purpose) when 'henvendelser_service' then (select kp.har('henvendelser_service','se')) else (select kp.har('henvendelser_salg','se')) end),
  f as (select h.* from maa h where (case when s is null then h.status <> 'Spam' when s = 'gamle' then h.gammel else h.status = s end)
      and (coalesce(p->>'type','') = '' or h.type = p->>'type') and (a is null or case a when 'ingen' then h.ansvarlig is null when 'mig' then h.ansvarlig = u and (s is not null or h.status <> 'Lukket') else h.ansvarlig::text = a end)
      and (nullif(p->>'fra','') is null or (h.created_at at time zone 'Europe/Copenhagen')::date >= (p->>'fra')::date) and (nullif(p->>'til','') is null or (h.created_at at time zone 'Europe/Copenhagen')::date <= (p->>'til')::date)
      and (q = '' or position(q in lower(concat_ws(' ', h.name, h.email, h.subject, h.brand))) > 0 or (length(cifre) >= 4 and position(cifre in regexp_replace(coalesce(h.phone,''), '\D', '', 'g')) > 0)))
  select jsonb_build_object('antal', (select count(*) from f), 'raekker', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'modtaget', x.created_at, 'navn', x.name, 'type', x.type, 'emne', x.purpose, 'produkt', x.subject, 'maerke', x.brand, 'status', x.status, 'ansvarlig', kp.navn(x.ansvarlig), 'ny', x.status = 'Ny' or (x.laest is null and x.status <> 'Spam'), 'gammel', x.gammel)
        order by (x.status = 'Ny' or (x.laest is null and x.status <> 'Spam')) desc, x.created_at desc), '[]') from (select * from f order by (status = 'Ny' or (laest is null and status <> 'Spam')) desc, created_at desc limit 50 offset (sd - 1) * 50) x),
    'tal', (select jsonb_build_object('alle', count(*) filter (where status <> 'Spam'), 'nye', count(*) filter (where status = 'Ny'), 'mine', count(*) filter (where ansvarlig = u and status not in ('Spam','Lukket')), 'gamle', count(*) filter (where gammel), 'spam', count(*) filter (where status = 'Spam')) from maa)) into r;
  return r || jsonb_build_object('harButikMail', kp.moeder()->>'butik_mail' is not null, 'maaIndstille', kp.har('aabningstider','rediger'), 'brugte', kp.rolle() in ('ceo','digital_arkitekt','butikschef'), 'medarbejdere', kp.henv_medarbejdere(),
    'bookere', case when kp.har('bookinger_salg','opret') or kp.har('bookinger_service','opret') then kp.book_medarbejdere() end);
end $function$;
CREATE OR REPLACE FUNCTION public.adm_historik(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o text[] := kp.historik_omraader(); v text := nullif(p->>'omraade',''); b text := nullif(p->>'bruger',''); f date := nullif(p->>'fra','')::date; t date := nullif(p->>'til','')::date; s int := greatest(coalesce((p->>'side')::int, 1), 1); r jsonb;
begin
  perform kp.kraev(cardinality(o) > 0, 'Du har ikke adgang til historikken');
  perform kp.kraev(v is null or v = any (o), 'Du har ikke adgang til den del af historikken');
  with a as (
    select 'h' || h.id k, h.id, h.tid, coalesce(h.bruger, 'Hjemmesiden') bruger, h.omraade, h.emne, h.emnenavn navn, h.handling, h.foer, h.efter, null::jsonb detaljer from public.kp_historik h where h.omraade = any (o)
    union all
    select 'l' || l.id, l.id, l.tid, coalesce((select kp.navn(l.bruger_id) where l.bruger_id is not null), l.bruger, 'Hjemmesiden'), case when l.omraade like 'bookinger%' then 'bookinger' when l.omraade like 'henvendelser%' then 'henvendelser' else l.omraade end, null, null, l.handling, null, null, l.detaljer
      from public.kp_log l where (select kp.fuld()) and (l.omraade in ('brugere','testtilstand','persondata','eksport') or l.handling in ('booking slettet','henvendelse slettet'))),
  g as (select * from a where (v is null or a.omraade = v) and (f is null or (a.tid at time zone 'Europe/Copenhagen')::date >= f) and (t is null or (a.tid at time zone 'Europe/Copenhagen')::date <= t)),
  x as (select * from g where b is null or g.bruger = b),
  y as (select * from x order by tid desc, k desc limit 50 offset (s - 1) * 50)
  select jsonb_build_object('antal', (select count(*) from x), 'side', s, 'brugere', (select coalesce(jsonb_agg(distinct bruger), '[]') from a), 'omraader', to_jsonb(o),
    'raekker', (select coalesce(jsonb_agg(jsonb_build_object('k', y.k, 'id', y.id, 'tid', y.tid, 'bruger', y.bruger, 'omraade', y.omraade, 'emne', y.emne, 'handling', y.handling, 'foer', y.foer, 'efter', y.efter, 'detaljer', y.detaljer,
        'navn', coalesce(y.navn, case when y.omraade in ('bookinger','henvendelser') and y.emne is not null then coalesce((select case when h.mode <> 'Booking' or case kp.omraade('Booking', h.purpose) when 'bookinger_service' then (select kp.har('bookinger_service','se')) else (select kp.har('bookinger_salg','se')) end then h.name end from public.henvendelser h where h.id::text = y.emne), 'Slettet kunde') end),
        'kan', y.k like 'h%' and (select kp.kan_gendannes(h) from public.kp_historik h where h.id = y.id)) order by y.tid desc, y.k desc), '[]') from y)) into r;
  return r;
end $function$;
CREATE OR REPLACE FUNCTION kp.ramte(p_dato date, t jsonb)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object('id', case when case kp.omraade('Booking', h.purpose) when 'bookinger_service' then (select kp.har('bookinger_service','se')) else (select kp.har('bookinger_salg','se')) end then h.id end, 'dato', h.date, 'tid', h.time, 'navn', case when case kp.omraade('Booking', h.purpose) when 'bookinger_service' then (select kp.har('bookinger_service','se')) else (select kp.har('bookinger_salg','se')) end then h.name end) order by h.time), '[]') from public.henvendelser h
  where h.mode = 'Booking' and h.date = p_dato::text and h.status in ('Ny','Bekræftet') and kp.moede_start(h.date, h.time) > now()
    and (t is null or t->>'a' is null or kp.minut(h.time) < kp.minut(t->>'a') or kp.minut(h.time) + coalesce(h.varighed, 60) > kp.minut(t->>'l')) $function$;
CREATE OR REPLACE FUNCTION public.adm_eksport(p_mode text)
 RETURNS SETOF jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n int;
begin
  perform kp.kraev(kp.har(kp.omraade(p_mode, ''), 'eksporter') or kp.har(kp.omraade(p_mode, 'service'), 'eksporter'), 'Du har ikke adgang til at eksportere kundedata');
  perform kp.kraev_frisk();
  select count(*) into n from public.henvendelser x where (x.mode = 'Booking') = (p_mode = 'Booking') and case kp.omraade(x.mode, x.purpose) when 'bookinger_salg' then (select kp.har('bookinger_salg','eksporter')) when 'bookinger_service' then (select kp.har('bookinger_service','eksporter')) when 'henvendelser_salg' then (select kp.har('henvendelser_salg','eksporter')) when 'henvendelser_service' then (select kp.har('henvendelser_service','eksporter')) end;
  perform kp.skriv('kundedata eksporteret', 'eksport', jsonb_build_object('type', p_mode, 'antal', n));
  return query select (to_jsonb(x) - 'kort_hash' - 'details') || jsonb_build_object('ansvarlig', kp.navn(x.ansvarlig)) from public.henvendelser x where (x.mode = 'Booking') = (p_mode = 'Booking') and case kp.omraade(x.mode, x.purpose) when 'bookinger_salg' then (select kp.har('bookinger_salg','eksporter')) when 'bookinger_service' then (select kp.har('bookinger_service','eksporter')) when 'henvendelser_salg' then (select kp.har('henvendelser_salg','eksporter')) when 'henvendelser_service' then (select kp.har('henvendelser_service','eksporter')) end order by x.created_at desc;
end $function$;
-- Alle brugerens rettigheder på én gang. Samme regler som kp.har
CREATE OR REPLACE FUNCTION kp.mine_rettigheder()
 RETURNS text[]
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r text := kp.rolle(); u uuid := nullif(kp.jwt()->>'sub','')::uuid;
begin
  if r is null then return '{}'; end if;
  return (select coalesce(array_agg(x.o || '.' || x.h order by x.i, x.j), '{}') from (select o, h, i, j from unnest(kp.omraader() || array['indstillinger','brugere','log','teknik']) with ordinality a(o, i), unnest(array['se','opret','rediger','offentliggoer','eksporter','slet']) with ordinality b(h, j)) x
    left join public.kp_bruger_rettigheder e on e.user_id = u and e.omraade = x.o and e.handling = x.h
    left join public.kp_rolle_rettigheder s on s.rolle = r and s.omraade = x.o and s.handling = x.h
    where x.o <> 'rolex' and case when r = 'digital_arkitekt' then true when r = 'ceo' then x.o <> 'teknik' when x.o in ('brugere','log','indstillinger','teknik') then false else coalesce(e.tilladt, s.rolle is not null) end);
end $function$;
revoke all on function kp.mine_rettigheder() from public, anon, authenticated;
CREATE OR REPLACE FUNCTION public.adm_mig()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid := nullif(kp.jwt()->>'sub','')::uuid; r text; aktuel text := kp.rolle(); p public.kp_profiler; m text[];
begin
  select * into p from public.kp_profiler where user_id = u;
  select rolle into r from public.kp_brugerroller where user_id = u;
  if p.user_id is null or not p.aktiv or (p.slutdato is not null and p.slutdato < kp.idag()) or not kp.session_ok() then return jsonb_build_object('adgang', false); end if;
  if aktuel is null then return jsonb_build_object('adgang', false, 'tofaktor', case when kp.har_faktor(u) then 'kode' else 'opsaet' end); end if;
  m := kp.mine_rettigheder();
  return jsonb_build_object('adgang', true, 'id', u, 'email', p.email, 'fornavn', p.fornavn, 'efternavn', p.efternavn, 'rolle', r, 'rollenavn', kp.rollenavn(r),
    'fuld', aktuel in ('ceo','digital_arkitekt'), 'harTofaktor', kp.har_faktor(u), 'slutdato', p.slutdato, 'foersteBesoegIdag', p.sidst_velkommen is distinct from kp.idag(),
    'rettigheder', to_jsonb(m),
    'nyeBookinger', (select count(*) from public.henvendelser x where x.mode = 'Booking' and x.status = 'Ny' and kp.omraade(x.mode, x.purpose) || '.se' = any (m)),
    'nyeHenvendelser', (select count(*) from public.henvendelser x where x.mode <> 'Booking' and x.status = 'Ny' and kp.omraade(x.mode, x.purpose) || '.se' = any (m)),
    'maaSeBookinger', m && array['bookinger_salg.se','bookinger_service.se'], 'maaSeHenvendelser', m && array['henvendelser_salg.se','henvendelser_service.se'],
    'beskeder', (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'tekst', b.tekst, 'tid', b.oprettet) order by b.id desc), '[]'::jsonb) from public.kp_beskeder b where b.til = u and b.laest is null));
end $function$;
CREATE OR REPLACE FUNCTION kp.ledige(p_dato date, p_aaben integer, p_luk integer, p_uden uuid DEFAULT NULL::uuid, p_laengde integer DEFAULT NULL::integer)
 RETURNS SETOF text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v jsonb := kp.moeder(); l int := coalesce(p_laengde, (v->>'laengde')::int); pause int := (v->>'pause')::int; samtidige int := (v->>'samtidige')::int; s int; fri boolean;
  foerste int := greatest(p_aaben, coalesce(kp.minut(v->>'foerste'), 0)); sidste int := least(p_luk - l, coalesce(kp.minut(v->>'sidste'), 1439));
  dag timestamp := p_dato; tidligst timestamptz := now() + make_interval(mins => (v->>'varsel')::int);
begin
  -- En dag uden bookinger og spærringer er fri. Kun de andre dage tjekkes tid for tid
  fri := not exists (select 1 from public.henvendelser h where h.mode = 'Booking' and h.date = p_dato::text and h.status in ('Ny','Bekræftet','Gennemført')) and not exists (select 1 from public.kp_spaerringer q where q.dato = p_dato);
  for s in select generate_series(foerste, sidste, (v->>'laengde')::int + pause) loop
    if (dag + make_interval(mins => s)) at time zone 'Europe/Copenhagen' >= tidligst and (case when fri then samtidige > 0 else kp.er_ledig(p_dato, s, l, p_uden, pause, samtidige) end) then return next lpad((s / 60)::text, 2, '0') || ':' || lpad((s % 60)::text, 2, '0'); end if;
  end loop;
end $function$;
notify pgrst, 'reload schema';
