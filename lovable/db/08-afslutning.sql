-- TRIN 7: historik med gendannelse, persondata og automatisk oprydning. Kan køres igen uden skade.
-- Kører efter 07-indhold.sql. Loggen og historikken kan stadig ikke rettes eller slettes af nogen

-- Ved en gendannelse står det i historikken, at det var en gendannelse
create or replace function kp.historik(p_omraade text, p_emne text, p_navn text, p_handling text, p_foer jsonb, p_efter jsonb) returns void language sql security definer set search_path = '' as $$
  insert into public.kp_historik (bruger_id, bruger, omraade, emne, emnenavn, handling, foer, efter)
  values (nullif(kp.jwt()->>'sub','')::uuid, kp.mit_navn(), p_omraade, p_emne, p_navn, case when current_setting('kp.gendan', true) = 'ja' then 'gendannet (' || p_handling || ')' else p_handling end, p_foer, p_efter) $$;

-- ------------------------------------------------------------------ historik: CEO og Digital Arkitekt ser alt, butikschefen kun produkter, bookinger og åbningstider
create or replace function kp.historik_omraader() returns text[] language sql stable security definer set search_path = '' as $$
  select case when kp.fuld() then array['produkter','i_fokus','bookinger','moeder','henvendelser','aabningstider','topbesked','medarbejdere','servicepriser','nyheder','kampagner','historie','indhold','brugere','testtilstand','persondata','eksport']
    when kp.rolle() = 'butikschef' then array['produkter','i_fokus','bookinger','moeder','aabningstider'] else '{}'::text[] end $$;
create or replace function kp.kan_gendannes(h public.kp_historik) returns boolean language sql stable security definer set search_path = '' as $$
  select case
    when h.omraade = 'produkter' and h.handling = 'slettet permanent' then kp.fuld()
    when h.omraade = 'produkter' then h.foer is not null and h.foer <> '{}' and h.handling !~ '^(oprettet|flyttet|gennemgået|gendannet \(oprettet)' and exists (select 1 from public.kp_produkter p where p.nr::text = h.emne)
    when h.omraade in ('medarbejdere','servicepriser','nyheder','kampagner','topbesked','historie') then h.emne <> 'raekke' and h.foer is not null
    when h.omraade = 'aabningstider' then h.emne = 'uge' or h.emne >= kp.idag()::text else false end $$;
-- p: {"omraade","bruger","fra","til","side"}. Adgang, testtilstand, eksport og persondata ligger i loggen og vises sammen med resten
create or replace function public.adm_historik(p jsonb) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare o text[] := kp.historik_omraader(); v text := nullif(p->>'omraade',''); b text := nullif(p->>'bruger',''); f date := nullif(p->>'fra','')::date; t date := nullif(p->>'til','')::date; s int := greatest(coalesce((p->>'side')::int, 1), 1); r jsonb;
begin
  perform kp.kraev(cardinality(o) > 0, 'Du har ikke adgang til historikken');
  perform kp.kraev(v is null or v = any (o), 'Du har ikke adgang til den del af historikken');
  with a as (
    select 'h' || h.id k, h.id, h.tid, coalesce(h.bruger, 'Hjemmesiden') bruger, h.omraade, h.emne, h.emnenavn navn, h.handling, h.foer, h.efter, null::jsonb detaljer from public.kp_historik h where h.omraade = any (o)
    union all
    select 'l' || l.id, l.id, l.tid, coalesce((select kp.navn(l.bruger_id) where l.bruger_id is not null), l.bruger, 'Hjemmesiden'), case when l.omraade like 'bookinger%' then 'bookinger' when l.omraade like 'henvendelser%' then 'henvendelser' else l.omraade end, null, null, l.handling, null, null, l.detaljer
      from public.kp_log l where kp.fuld() and (l.omraade in ('brugere','testtilstand','persondata','eksport') or l.handling in ('booking slettet','henvendelse slettet'))),
  g as (select * from a where (v is null or a.omraade = v) and (f is null or (a.tid at time zone 'Europe/Copenhagen')::date >= f) and (t is null or (a.tid at time zone 'Europe/Copenhagen')::date <= t)),
  x as (select * from g where b is null or g.bruger = b),
  y as (select * from x order by tid desc, k desc limit 50 offset (s - 1) * 50)
  select jsonb_build_object('antal', (select count(*) from x), 'side', s, 'brugere', (select coalesce(jsonb_agg(distinct bruger), '[]') from a), 'omraader', to_jsonb(o),
    'raekker', (select coalesce(jsonb_agg(jsonb_build_object('k', y.k, 'id', y.id, 'tid', y.tid, 'bruger', y.bruger, 'omraade', y.omraade, 'emne', y.emne, 'handling', y.handling, 'foer', y.foer, 'efter', y.efter, 'detaljer', y.detaljer,
        'navn', coalesce(y.navn, case when y.omraade in ('bookinger','henvendelser') and y.emne is not null then coalesce((select case when h.mode <> 'Booking' or kp.maa_booking(h.purpose, 'se') then h.name end from public.henvendelser h where h.id::text = y.emne), 'Slettet kunde') end),
        'kan', y.k like 'h%' and (select kp.kan_gendannes(h) from public.kp_historik h where h.id = y.id)) order by y.tid desc, y.k desc), '[]') from y)) into r;
  return r;
end $$;

-- Udgaven fra lige før ændringen p_id. For et produkt regnes der baglæns fra i dag, så alle felter kommer med
create or replace function kp.udgave(h public.kp_historik) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare r jsonb; x record;
begin
  if h.omraade <> 'produkter' or h.handling = 'slettet permanent' then return h.foer; end if;
  select to_jsonb(p) into r from public.kp_produkter p where p.nr::text = h.emne;
  for x in select foer from public.kp_historik where omraade = 'produkter' and emne = h.emne and id >= h.id and foer is not null and handling <> 'gennemgået' order by id desc loop r := r || x.foer; end loop;
  return r;
end $$;
create or replace function kp.historik_hent(p_id bigint) returns public.kp_historik language plpgsql stable security definer set search_path = '' as $$
declare h public.kp_historik;
begin
  select * into h from public.kp_historik where id = p_id;
  perform kp.kraev(h.id is not null and h.omraade = any (kp.historik_omraader()), 'Du har ikke adgang til den del af historikken');
  perform kp.kraev(kp.kan_gendannes(h), 'Den ændring kan ikke gendannes');
  return h;
end $$;
-- Hvad bliver ændret? Intet gemmes. nu = sådan er det i dag, bliver = sådan bliver det
create or replace function public.adm_gendan_vis(p_id bigint) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare h public.kp_historik := kp.historik_hent(p_id); u jsonb := kp.udgave(h); nu jsonb; v int; ud boolean := false; k text; a jsonb := '{}'; b jsonb := '{}';
  felter constant text[] := array['kategori','maerke','navn','navn_en','ref','pris','stoerrelse','materiale','urvaerk','vandtaethed','leveres_paa','kollektion','skive','type','tekst_da','tekst_en','billeder','status','synlighed'];
begin
  if h.omraade = 'produkter' then
    if h.handling = 'slettet permanent' then return jsonb_build_object('omraade', h.omraade, 'emne', h.emne, 'navn', h.emnenavn, 'slettet', true, 'nu', null, 'bliver', (select jsonb_object_agg(e.key, e.value) from jsonb_each(u) e where e.key = any (felter) and e.key <> 'synlighed'), 'version', 0); end if;
    select to_jsonb(p), p.version into nu, v from public.kp_produkter p where p.nr::text = h.emne;
    foreach k in array felter loop if nullif(nu->k, 'null') is distinct from nullif(u->k, 'null') then a := a || jsonb_build_object(k, nu->k); b := b || jsonb_build_object(k, u->k); end if; end loop;
    return jsonb_build_object('omraade', h.omraade, 'emne', h.emne, 'navn', h.emnenavn, 'nu', a, 'bliver', b, 'version', v);
  elsif h.omraade = 'aabningstider' then
    nu := case when h.emne = 'uge' then jsonb_build_object('uge', kp.tider()->'uge') else kp.tider()->'datoer'->h.emne end;
    return jsonb_build_object('omraade', h.omraade, 'emne', h.emne, 'navn', h.emnenavn, 'nu', nu, 'bliver', u, 'version', (kp.tider()->>'version')::int);
  end if;
  select kladde, i.version into nu, v from public.kp_indhold i where i.id::text = h.emne;
  -- Var det udgaven på hjemmesiden, der blev ændret, kommer den tilbage på hjemmesiden. Ellers bliver den en kladde
  ud := h.handling ~ '(offentliggjort|fjernet fra siden)';
  return jsonb_build_object('omraade', h.omraade, 'emne', h.emne, 'navn', h.emnenavn, 'slettet', nu is null, 'nu', nu, 'bliver', u, 'version', coalesce(v, 0), 'ud', ud);
end $$;
-- p_felter: kun for produkter, de felter der skal gendannes. p_tid: dagens eller ugens almindelige tid, som serveren regner ud
create or replace function public.adm_gendan(p_id bigint, p_felter jsonb, p_tid jsonb, p_version int, p_alligevel boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare h public.kp_historik := kp.historik_hent(p_id); d jsonb := public.adm_gendan_vis(p_id); u jsonb := d->'bliver'; r jsonb; ty text; i uuid;
begin
  if (d->>'version')::int is distinct from p_version then raise exception 'Der er ændret noget, siden du åbnede vinduet. Luk det, og prøv igen'; end if;
  perform set_config('kp.gendan', 'ja', true);
  if h.omraade = 'produkter' and coalesce((d->>'slettet')::boolean, false) then
    r := kp.produkt_gem(null, jsonb_strip_nulls(u), null, 'oprettet');
    r := jsonb_build_object('gemt', true, 'nr', r->'nr');
  elsif h.omraade = 'produkter' then
    if jsonb_typeof(p_felter) is distinct from 'array' then raise exception 'Vælg, hvad der skal gendannes'; end if;
    select jsonb_object_agg(e.key, e.value) into u from jsonb_each(u) e where p_felter ? e.key;
    if u is null then raise exception 'Vælg, hvad der skal gendannes'; end if;
    perform kp.produkt_gem(h.emne::bigint, u, p_version, 'rettet');
    r := jsonb_build_object('gemt', true, 'nr', h.emne::bigint);
  elsif h.omraade = 'aabningstider' and h.emne = 'uge' then
    r := public.adm_tider_uge(coalesce(nullif(u->'uge', 'null'), p_tid), p_version, p_alligevel);
  elsif h.omraade = 'aabningstider' and (u is null or u = 'null') then
    r := public.adm_tider_dag_fjern(h.emne, p_tid, p_version, p_alligevel);
  elsif h.omraade = 'aabningstider' then
    r := public.adm_tider_dage(jsonb_build_array(u || jsonb_build_object('dato', h.emne)), p_version, p_alligevel);
  else
    ty := case h.omraade when 'medarbejdere' then 'medarbejder' when 'servicepriser' then 'servicepris' when 'nyheder' then 'nyhed' when 'kampagner' then 'kampagne' when 'topbesked' then 'besked' else 'historie' end;
    i := h.emne::uuid;
    if coalesce((d->>'slettet')::boolean, false) then
      perform kp.kraev(kp.maa_indhold(ty, 'opret'), 'Du har ikke adgang til at oprette dette indhold');
      insert into public.kp_indhold (id, type, kladde, af, raekke) values (i, ty, kp.indhold_ren(ty, u), kp.mit_navn(), coalesce((select max(raekke) + 1 from public.kp_indhold where type = ty), 0));
      perform kp.indhold_historik(x, 'oprettet', null, x.kladde) from public.kp_indhold x where x.id = i;
      if (d->>'ud')::boolean then perform public.adm_indhold_gem(ty, i, u, 1, true); end if;
    else perform public.adm_indhold_gem(ty, i, u, p_version, (d->>'ud')::boolean); end if;
    r := jsonb_build_object('gemt', true);
  end if;
  perform set_config('kp.gendan', '', true);
  if (r->>'gemt')::boolean then perform kp.skriv('tidligere udgave gendannet', h.omraade, jsonb_build_object('navn', h.emnenavn, 'fra', to_char(h.tid at time zone 'Europe/Copenhagen', 'YYYY-MM-DD HH24:MI'))); end if;
  return r;
end $$;

-- ------------------------------------------------------------------ persondata: kun CEO og Digital Arkitekt
-- Hele e-mailen eller hele telefonnummeret (de sidste 8 cifre), så man ikke kan bladre i kunder
create or replace function kp.person(p_soeg text) returns setof public.henvendelser language plpgsql stable security definer set search_path = '' as $$
declare q text := lower(trim(coalesce(p_soeg,''))); c text := regexp_replace(q, '\D', '', 'g');
begin
  perform kp.kraev(kp.fuld(), 'Kun CEO og Digital Arkitekt har adgang til persondata');
  if q ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return query select * from public.henvendelser h where lower(trim(h.email)) = q;
  elsif q ~ '^[+0-9 ().-]+$' and length(c) between 8 and 15 then return query select * from public.henvendelser h where right(regexp_replace(coalesce(h.phone,''), '\D', '', 'g'), 8) = right(c, 8);
  else raise exception 'Skriv hele e-mailen eller hele telefonnummeret'; end if;
end $$;
create or replace function kp.person_mails(p_soeg text) returns text[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(distinct m), '{}') from (select lower(trim(p_soeg)) m where p_soeg like '%@%' union select lower(trim(email)) from kp.person(p_soeg)) x where m <> '' $$;
create or replace function kp.person_kommende(p_soeg text) returns int language sql stable security definer set search_path = '' as $$
  select count(*)::int from kp.person(p_soeg) where mode = 'Booking' and status in ('Ny','Bekræftet') and kp.moede_start(date, time) > now() $$;
create or replace function public.adm_person(p_soeg text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb; m text[] := kp.person_mails(p_soeg);
begin
  select jsonb_build_object('raekker', coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'mode', h.mode, 'modtaget', h.created_at, 'navn', h.name, 'email', h.email, 'telefon', h.phone, 'type', h.type, 'emne', h.purpose, 'produkt', h.subject, 'maerke', h.brand, 'dato', h.date, 'tid', h.time, 'status', h.status, 'besked', h.message, 'note', h.note) order by h.created_at desc), '[]'),
    'emails', coalesce(jsonb_agg(distinct lower(trim(h.email))) filter (where h.email <> ''), '[]'), 'telefoner', coalesce(jsonb_agg(distinct h.phone) filter (where h.phone <> ''), '[]')) into r from kp.person(p_soeg) h;
  r := r || jsonb_build_object('nyhedsbrev', (select coalesce(jsonb_agg(jsonb_build_object('email', n.email, 'tilmeldt', n.created_at)), '[]') from public.nyhedsbrev n where lower(n.email) = any (m)), 'mails', (select count(*) from public.kp_mails x where lower(x.til) = any (m)), 'kommende', kp.person_kommende(p_soeg));
  perform kp.skriv('kundedata slået op', 'persondata', jsonb_build_object('antal', jsonb_array_length(r->'raekker')));
  return r;
end $$;
create or replace function public.adm_person_eksport(p_soeg text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb; m text[] := kp.person_mails(p_soeg);
begin
  perform kp.kraev_frisk();
  select jsonb_build_object('raekker', coalesce(jsonb_agg((to_jsonb(h) - 'kort_hash' - 'details' - 'laest' - 'version' - 'booking') || jsonb_build_object('ansvarlig', kp.navn(h.ansvarlig), 'budget', h.details->>'budget') order by h.created_at desc), '[]')) into r from kp.person(p_soeg) h;
  r := r || jsonb_build_object('nyhedsbrev', (select coalesce(jsonb_agg(jsonb_build_object('email', n.email, 'tilmeldt', n.created_at)), '[]') from public.nyhedsbrev n where lower(n.email) = any (m)), 'mails', (select coalesce(jsonb_agg(jsonb_build_object('tid', x.tid, 'til', x.til, 'type', x.type, 'status', x.status) order by x.id desc), '[]') from public.kp_mails x where lower(x.til) = any (m)));
  perform kp.skriv('en kundes data eksporteret', 'persondata', jsonb_build_object('antal', jsonb_array_length(r->'raekker')));
  return r;
end $$;
-- Anonymisering fjerner alt om personen, men beholder dato, formål og status til statistikken
create or replace function kp.ryd_personer(p_ids uuid[], p_slet boolean) returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  update public.kp_mails set til = '(slettet)' where henvendelse = any (p_ids);
  if p_slet then delete from public.henvendelser where id = any (p_ids);
  else update public.henvendelser set name = 'Anonymiseret', email = '', phone = null, message = null, note = null, subject = null, details = '{}', kort_hash = null, oprettet_af = null, laest = coalesce(laest, now()), opdateret = now(), version = version + 1,
    status = case when mode = 'Besked' and status in ('Ny','I gang','Venter på kunden') then 'Lukket' when mode = 'Booking' and status in ('Ny','Bekræftet') then 'Aflyst' else status end where id = any (p_ids); end if;
  get diagnostics n = row_count; return n;
end $$;
create or replace function public.adm_person_slet(p_soeg text, p_slet boolean, p_grund text, p_antal int) returns int language plpgsql security definer set search_path = '' as $$
declare i uuid[]; m text[] := kp.person_mails(p_soeg); n int; b int; g text := nullif(trim(left(coalesce(p_grund,''), 300)), '');
begin
  if p_slet is null then raise exception 'Vælg, om kunden skal slettes eller anonymiseres'; end if;
  if length(g) is null or length(g) < 5 then raise exception 'Skriv en begrundelse'; end if;
  if g ~ '@' or g ~ '\d{8}' then raise exception 'Skriv ikke kundens e-mail eller telefon i begrundelsen, for den bliver i loggen'; end if;
  perform kp.kraev_frisk();
  if kp.person_kommende(p_soeg) > 0 then raise exception 'Kunden har en kommende booking. Aflys den først'; end if;
  select coalesce(array_agg(id), '{}') into i from kp.person(p_soeg);
  if cardinality(i) is distinct from p_antal then raise exception 'Der er kommet noget nyt om kunden, siden du søgte. Søg igen'; end if;
  n := kp.ryd_personer(i, p_slet);
  update public.kp_mails set til = '(slettet)' where lower(til) = any (m);
  delete from public.nyhedsbrev where lower(email) = any (m); get diagnostics b = row_count;
  if n + b = 0 then raise exception 'Der er ingen oplysninger om kunden'; end if;
  perform kp.skriv(case when p_slet then 'kundedata slettet' else 'kundedata anonymiseret' end, 'persondata', jsonb_build_object('antal', n, 'nyhedsbrev', b, 'grund', g));
  return n;
end $$;

-- ------------------------------------------------------------------ slet automatisk: slået fra, indtil der er valgt en periode. Kun det, der er afsluttet
create or replace function kp.gamle(p_mdr int) returns uuid[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(id), '{}') from public.henvendelser h where h.status in ('Gennemført','Aflyst','Udeblevet','Besvaret','Lukket','Spam') and greatest(coalesce(h.opdateret, h.created_at), case when h.mode = 'Booking' then kp.moede_start(h.date, h.time) end) < now() - make_interval(months => p_mdr) $$;
create or replace function public.adm_slet_efter() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform kp.kraev(kp.fuld(), 'Kun CEO og Digital Arkitekt har adgang til persondata');
  return jsonb_build_object('maaneder', kp.indstilling('slet_efter'), 'sidst', kp.indstilling('slet_sidst'), 'antal', (select jsonb_object_agg(m, cardinality(kp.gamle(m))) from unnest(array[3,6,12,18,24,36,60]) m));
end $$;
create or replace function public.adm_slet_efter_saet(p_maaneder int) returns void language plpgsql security definer set search_path = '' as $$
declare f jsonb := kp.indstilling('slet_efter');
begin
  perform kp.kraev(kp.fuld(), 'Kun CEO og Digital Arkitekt har adgang til persondata');
  if p_maaneder is not null and p_maaneder not in (3,6,12,18,24,36,60) then raise exception 'Vælg en af perioderne'; end if;
  perform kp.kraev_frisk();
  if p_maaneder is null then delete from public.kp_indstillinger where noegle = 'slet_efter'; else perform kp.saet('slet_efter', to_jsonb(p_maaneder)); end if;
  perform kp.skriv(case when p_maaneder is null then 'automatisk sletning slået fra' else 'automatisk sletning valgt' end, 'persondata', jsonb_build_object('foer', coalesce(f #>> '{}', 'Slået fra'), 'maaneder', p_maaneder));
end $$;
-- Kører højst én gang i døgnet, når der sker noget på siden (et login eller en ny henvendelse). Fejler den, må det aldrig stoppe andet
create or replace function kp.ryd_op() returns trigger language plpgsql security definer set search_path = '' as $$
declare m int := (kp.indstilling('slet_efter') #>> '{}')::int; i uuid[]; n int;
begin
  if m is null or coalesce((kp.indstilling('slet_sidst')->>'tid')::timestamptz, '-infinity') > now() - interval '20 hours' or not pg_try_advisory_xact_lock(18870108) then return null; end if;
  begin
    i := kp.gamle(m);
    insert into public.kp_indstillinger (noegle, vaerdi) values ('slet_sidst', jsonb_build_object('tid', now(), 'antal', cardinality(i))) on conflict (noegle) do update set vaerdi = excluded.vaerdi, aendret = now();
    if cardinality(i) > 0 then
      n := kp.ryd_personer(i, true);
      insert into public.kp_log (bruger, handling, omraade, detaljer) values ('Automatisk', 'gamle kundedata slettet automatisk', 'persondata', jsonb_build_object('antal', n, 'maaneder', m));
    end if;
  exception when others then perform public.srv_fejl('automatisk sletning', sqlstate); end;
  return null;
end $$;
drop trigger if exists kp_log_ryd on public.kp_log;
create trigger kp_log_ryd after insert on public.kp_log for each statement execute function kp.ryd_op();
drop trigger if exists kp_henv_ryd on public.henvendelser;
create trigger kp_henv_ryd after insert on public.henvendelser for each statement execute function kp.ryd_op();

-- ------------------------------------------------------------------ hvem må kalde hvad
do $$ declare f record; begin
  for f in select p.oid::regprocedure sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where (n.nspname = 'public' and (p.proname like 'adm\_%' or p.proname like 'srv\_%'))
              or (n.nspname = 'kp' and p.proname in ('historik','historik_omraader','kan_gendannes','udgave','historik_hent','person','person_mails','person_kommende','ryd_personer','gamle','ryd_op')) loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname like 'adm\_%' then execute format('grant execute on function %s to authenticated', f.sig);
    elsif f.proname like 'srv\_%' then execute format('grant execute on function %s to service_role', f.sig); end if;
  end loop; end $$;
notify pgrst, 'reload schema';
