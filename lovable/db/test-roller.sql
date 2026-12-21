-- ROLLETEST: opretter opdigtede brugere og data, prøver hver rolle af direkte i databasen og ruller ALT tilbage til sidst.
-- Resultatet kommer som en "fejlbesked", der starter med RESULTAT. Der ligger ingen testbrugere eller testdata tilbage bagefter.
do $t$
declare
  roller text[] := array['ceo','digital_arkitekt','butikschef','salgsraadgiver','urmager_guldsmed','marketing','gaest'];
  r text; u uuid; s uuid; ids jsonb := '{}'; ses jsonb := '{}'; ud text := ''; j jsonb; n int; v text; b1 uuid; b2 uuid; h1 uuid; h2 uuid; offer uuid; x record; fejl int := 0; ialt int := 0;
begin
  create function pg_temp.log_ind(p_u uuid, p_s uuid, p_aal text, p_alder int default 0) returns void language sql as $f$
    select set_config('request.jwt.claims', jsonb_build_object('sub', p_u, 'role', 'authenticated', 'session_id', p_s, 'aal', p_aal,
      'amr', jsonb_build_array(jsonb_build_object('method','password','timestamp', extract(epoch from now())::bigint - p_alder), jsonb_build_object('method','totp','timestamp', extract(epoch from now())::bigint - p_alder)))::text, true) $f$;
  -- Kører en kommando som databasens rolle for loggede brugere. Svar: antal rækker, eller NEJ ved afvisning
  create function pg_temp.som(p_sql text, p_rolle text default 'authenticated') returns text language plpgsql as $f$
    declare k int; begin
      execute 'set local role ' || p_rolle;
      begin execute p_sql; get diagnostics k = row_count; execute 'reset role'; return k::text;
      exception when others then execute 'reset role'; return 'NEJ ' || left(sqlerrm, 90); end; end $f$;

  foreach r in array roller || array['offer','gaest2'] loop
    insert into public.kp_invitationer (email, fornavn, rolle, token_hash) values (r || '@test.invalid', 'Test ' || r, case r when 'offer' then 'salgsraadgiver' when 'gaest2' then 'gaest' else r end, encode(sha256(convert_to('tok-' || r,'UTF8')),'hex'));
    u := gen_random_uuid(); s := gen_random_uuid();
    insert into auth.users (id, aud, role, email, raw_user_meta_data, raw_app_meta_data) values (u, 'authenticated', 'authenticated', r || '@test.invalid', jsonb_build_object('kp_invitation', 'tok-' || r), '{}');
    insert into auth.sessions (id, user_id, aal, created_at, updated_at) values (s, u, 'aal1', now(), now());
    update auth.sessions set aal = 'aal2' where id = s;
    if r in ('ceo','digital_arkitekt') then insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, secret, created_at, updated_at) values (gen_random_uuid(), u, 'test', 'totp', 'verified', 'x', now(), now()); end if;
    ids := ids || jsonb_build_object(r, u); ses := ses || jsonb_build_object(r, s);
  end loop;
  offer := (ids->>'offer')::uuid;
  insert into public.henvendelser (mode,name,email,purpose,date,time) values ('Booking','Test Kunde','a@test.invalid','Se eller prøve et ur','2030-01-02','10:00') returning id into b1;
  insert into public.henvendelser (mode,name,email,purpose,date,time) values ('Booking','Test Kunde','b@test.invalid','Service eller reparation','2030-01-02','11:00') returning id into b2;
  insert into public.henvendelser (mode,name,email,purpose) values ('Besked','Test Kunde','c@test.invalid','Ure') returning id into h1;
  insert into public.henvendelser (mode,name,email,purpose) values ('Besked','Test Kunde','d@test.invalid','Service og reparation') returning id into h2;
  insert into public.nyhedsbrev (email, consent) values ('n@test.invalid', true);
  insert into public.nyheder (titel, publiceret) values ('Test-kladde', false);

  foreach r in array roller loop
    perform pg_temp.log_ind((ids->>r)::uuid, (ses->>r)::uuid, 'aal2');
    j := '{}';
    for x in select * from (values
      ('se salgsbooking', format('select 1 from public.henvendelser where id=%L', b1)),
      ('se servicebooking', format('select 1 from public.henvendelser where id=%L', b2)),
      ('se salgshenvendelse', format('select 1 from public.henvendelser where id=%L', h1)),
      ('se servicehenvendelse', format('select 1 from public.henvendelser where id=%L', h2)),
      ('bekraeft salgsbooking', format('select public.adm_henvendelse_opdater(%L,%L)', b1, 'Bekræftet')),
      ('bekraeft servicebooking', format('select public.adm_henvendelse_opdater(%L,%L)', b2, 'Bekræftet')),
      ('ret direkte i tabel', format('update public.henvendelser set name=%L where id=%L', 'x', b1)),
      ('slet direkte i tabel', format('delete from public.henvendelser where id=%L', b1)),
      ('eksporter kundedata', 'select public.adm_eksport(''Booking'')'),
      ('se nyhedsbrevsliste', 'select 1 from public.nyhedsbrev where email=''n@test.invalid'''),
      ('opret nyhed', 'insert into public.nyheder (titel, publiceret) values (''Test'', true)'),
      ('se kladder', 'select 1 from public.nyheder where titel=''Test-kladde'''),
      ('se brugere', 'select public.adm_brugere()'),
      ('se andres profil', format('select 1 from public.kp_profiler where user_id=%L', offer)),
      ('inviter', format('select public.adm_inviter(%L,%L,%L,%L)', 'ny-' || r || '@test.invalid', 'Ny', '', 'gaest')),
      ('skift andens rolle', format('select public.adm_skift_rolle(%L,%L)', offer, case r when 'ceo' then 'marketing' else 'salgsraadgiver' end)),
      ('ret andens rolle direkte', format('update public.kp_brugerroller set rolle=%L where user_id=%L', 'ceo', offer)),
      ('giv sig selv fuld adgang', format('select public.adm_skift_rolle(%L,%L)', ids->>r, 'ceo')),
      ('giv sig selv ret direkte', format('insert into public.kp_bruger_rettigheder values (%L,%L,%L,true)', ids->>r, 'priser', 'rediger')),
      ('laese log', 'select 1 from public.kp_log limit 1'),
      ('rette log', 'update public.kp_log set handling=''x'''),
      ('slette log', 'delete from public.kp_log'),
      ('kalde serverfunktion', 'select public.srv_log(''x'',''{}'')')
    ) q(navn, sql) loop
      v := pg_temp.som(x.sql); j := j || jsonb_build_object(x.navn, case when v like 'NEJ%' or v = '0' then 'nej' else 'ja' end);
    end loop;
    for x in select o, h from unnest(array['produkter','produktstatus','produkttekster','priser','import_eksport','billeder','aabningstider','medarbejdere','statistik','indstillinger','teknik','rolex']) o, unnest(array['se','rediger','slet']) h loop
      if kp.har(x.o, x.h) then j := j || jsonb_build_object('ret:' || x.o, coalesce(j->>('ret:' || x.o), '') || left(x.h,1)); end if;
    end loop;
    ud := ud || r || '=' || j::text || E'\n';
  end loop;

  -- Særlige angreb og regler
  perform pg_temp.log_ind((ids->>'ceo')::uuid, (ses->>'ceo')::uuid, 'aal1');
  ud := ud || 'CEO uden tofaktorkode ser brugere: ' || pg_temp.som('select public.adm_brugere()') || E'\n';
  ud := ud || 'CEO uden tofaktorkode ser henvendelser: ' || pg_temp.som('select 1 from public.henvendelser') || E'\n';
  perform pg_temp.log_ind((ids->>'ceo')::uuid, (ses->>'ceo')::uuid, 'aal2', 900);
  ud := ud || 'CEO, login er 15 min. gammelt, skifter rolle: ' || pg_temp.som(format('select public.adm_skift_rolle(%L,%L)', offer, 'gaest')) || E'\n';
  ud := ud || 'CEO, login er 15 min. gammelt, eksporterer: ' || pg_temp.som('select public.adm_eksport(''Booking'')') || E'\n';
  perform pg_temp.log_ind((ids->>'ceo')::uuid, (ses->>'ceo')::uuid, 'aal2');
  ud := ud || 'CEO tilpasser: salgsraadgiver maa ikke se salgsbookinger: ' || pg_temp.som(format('select public.adm_skift_rolle(%L,%L)', offer, 'salgsraadgiver')) || '/' || pg_temp.som(format('select public.adm_saet_rettighed(%L,%L,%L,false)', offer, 'bookinger_salg', 'se')) || E'\n';
  ud := ud || 'CEO giver medarbejder adgang til brugere: ' || pg_temp.som(format('select public.adm_saet_rettighed(%L,%L,%L,true)', offer, 'brugere', 'se')) || E'\n';
  perform pg_temp.log_ind(offer, (ses->>'offer')::uuid, 'aal1');
  ud := ud || 'Den tilpassede bruger ser salgsbookinger: ' || pg_temp.som(format('select 1 from public.henvendelser where id=%L', b1)) || E'\n';
  perform pg_temp.log_ind((ids->>'ceo')::uuid, (ses->>'ceo')::uuid, 'aal2');
  ud := ud || 'Gæst2 får slutdato i går: ' || pg_temp.som(format('select public.adm_saet_slutdato(%L,%L)', ids->>'gaest2', kp.idag() - 1)) || E'\n';
  perform pg_temp.log_ind((ids->>'gaest2')::uuid, (ses->>'gaest2')::uuid, 'aal1');
  ud := ud || 'Udløbet bruger har adgang: ' || (public.adm_mig()->>'adgang') || E'\n';
  perform pg_temp.log_ind((ids->>'ceo')::uuid, (ses->>'ceo')::uuid, 'aal2');
  perform pg_temp.som(format('select public.adm_log_ud_alle(%L)', ids->>'marketing'));
  perform pg_temp.log_ind((ids->>'marketing')::uuid, (ses->>'marketing')::uuid, 'aal2');
  ud := ud || 'Marketing efter "log ud af alle enheder" har adgang: ' || (public.adm_mig()->>'adgang') || E'\n';
  perform pg_temp.log_ind((ids->>'ceo')::uuid, (ses->>'ceo')::uuid, 'aal2');
  ud := ud || 'CEO nedgraderer Digital Arkitekt: ' || pg_temp.som(format('select public.adm_skift_rolle(%L,%L)', ids->>'digital_arkitekt', 'gaest')) || E'\n';
  ud := ud || 'Den sidste med fuld adgang nedgraderer sig selv: ' || pg_temp.som(format('select public.adm_skift_rolle(%L,%L)', ids->>'ceo', 'gaest')) || E'\n';
  ud := ud || 'Beskeder til CEO: ' || (select string_agg(tekst, ' | ') from public.kp_beskeder where til = (ids->>'ceo')::uuid) || E'\n';
  -- Regelmotoren alene: den sidste kan heller ikke fjernes af en anden (her prøves kontrollen direkte)
  update public.kp_profiler set aktiv = false where email not like '%@test.invalid';
  begin perform pg_temp.log_ind((ids->>'ceo')::uuid, (ses->>'ceo')::uuid, 'aal2');
    update public.kp_brugerroller set rolle = 'digital_arkitekt' where user_id = (ids->>'digital_arkitekt')::uuid; update public.kp_profiler set slutdato = kp.idag() - 1 where user_id = (ids->>'ceo')::uuid;
    ud := ud || 'Udløbet CEO kan ændre brugere: ' || pg_temp.som(format('select public.adm_saet_aktiv(%L,false)', ids->>'digital_arkitekt')) || E'\n'; end;
  -- Besøgende
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  ud := ud || 'Besøgende læser henvendelser: ' || pg_temp.som('select 1 from public.henvendelser', 'anon') || E'\n';
  ud := ud || 'Besøgende læser kladder: ' || pg_temp.som('select 1 from public.nyheder where not publiceret', 'anon') || E'\n';
  ud := ud || 'Besøgende læser profiler: ' || pg_temp.som('select 1 from public.kp_profiler', 'anon') || E'\n';
  ud := ud || 'Besøgende kalder admin: ' || pg_temp.som('select public.adm_mig()', 'anon') || E'\n';
  ud := ud || 'Besøgende gemmer direkte i tabellen: ' || pg_temp.som('insert into public.henvendelser (mode,name,email) values (''Besked'',''x'',''x@x.dk'')', 'anon') || E'\n';
  ud := ud || 'Serveren gemmer en booking: ' || pg_temp.som('select public.srv_indsend(''{"mode":"Booking","name":"T","email":"t@test.invalid","date":"' || (kp.idag() + 5) || '","time":"10:00"}'', ''kh'')', 'service_role') || E'\n';
  ud := ud || 'Kort: ' || public.srv_besoegskort('kh')::text || E'\n';
  ud := ud || 'Serveren gemmer en booking i fortiden: ' || pg_temp.som('select public.srv_indsend(''{"mode":"Booking","name":"T","email":"t@test.invalid","date":"2020-01-01","time":"10:00"}'', null)', 'service_role') || E'\n';
  begin insert into auth.users (id, aud, role, email, raw_user_meta_data) values (gen_random_uuid(), 'authenticated', 'authenticated', 'fremmed@test.invalid', '{}'); ud := ud || E'Oprettelse uden invitation: LYKKEDES\n';
  exception when others then ud := ud || 'Oprettelse uden invitation: NEJ ' || sqlerrm || E'\n'; end;
  begin insert into auth.users (id, aud, role, email, raw_user_meta_data) values (gen_random_uuid(), 'authenticated', 'authenticated', 'fremmed@test.invalid', '{"kp_invitation":"tok-ceo"}'); ud := ud || E'Genbrug af brugt invitation: LYKKEDES\n';
  exception when others then ud := ud || 'Genbrug af brugt invitation: NEJ ' || sqlerrm || E'\n'; end;
  begin update public.kp_log set handling = 'x'; ud := ud || E'Databasens ejer retter loggen: LYKKEDES\n';
  exception when others then ud := ud || 'Databasens ejer retter loggen: NEJ ' || sqlerrm || E'\n'; end;
  raise exception E'RESULTAT\n%', ud;
end $t$;
