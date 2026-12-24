-- Hver højtidseffekt kan slås til og fra for sig. Værdier, der ikke er gemt, følger standarden i src/lib/hoejtid.ts
create or replace function kp.hoejtid_e() returns jsonb language sql stable security definer set search_path = '' as
$$ select coalesce(kp.indstilling('hoejtid_effekter'), '{}'::jsonb) $$;

create or replace function public.adm_hoejtid() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform kp.kraev(kp.har('teknik', 'se'), 'Kun Digital Arkitekt kan styre højtidseffekterne');
  return jsonb_build_object('valg', kp.hoejtid(), 'effekter', kp.hoejtid_e(), 'aendret', (select max(aendret) from public.kp_indstillinger where noegle in ('hoejtid', 'hoejtid_effekter')));
end $$;
drop function if exists public.adm_hoejtid_saet(text);
create or replace function public.adm_hoejtid_saet(p_valg text, p_effekter jsonb default null) returns void language plpgsql security definer set search_path = '' as $$
declare foer text := kp.hoejtid(); e jsonb := kp.hoejtid_e(); k text; v jsonb;
begin
  perform kp.kraev(kp.har('teknik', 'rediger'), 'Kun Digital Arkitekt kan styre højtidseffekterne');
  if p_valg is null or p_valg not in ('fra','auto','jul','nytaar','valentin','paaske') then raise exception 'Vælg en af effekterne'; end if;
  if p_effekter is not null then
    if jsonb_typeof(p_effekter) <> 'object' then raise exception 'Effekterne kunne ikke læses'; end if;
    for k, v in select * from jsonb_each(p_effekter) loop
      if k not in ('lag','fej','frost','lys','guldstoev','fyrvaerkeri','nedtaelling','grene','aeg') or jsonb_typeof(v) <> 'boolean' then raise exception 'Effekterne kunne ikke læses'; end if;
    end loop;
    for k, v in select * from jsonb_each(p_effekter) loop
      if coalesce(e -> k, to_jsonb(k <> 'aeg')) is distinct from v then perform kp.skriv('højtidseffekt slået ' || case when v = 'true'::jsonb then 'til' else 'fra' end, 'hoejtid', jsonb_build_object('effekt', k)); end if;
    end loop;
    if e || p_effekter <> e then perform kp.saet('hoejtid_effekter', e || p_effekter); end if;
  end if;
  if p_valg = foer then return; end if;
  perform kp.saet('hoejtid', to_jsonb(p_valg));
  perform kp.skriv('højtidseffekt ændret', 'hoejtid', jsonb_build_object('foer', foer, 'efter', p_valg));
end $$;

create or replace function public.pub_indhold() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('startet', kp.indstilling('indhold_flyttet') is not null, 'hoejtid', kp.hoejtid(), 'hoejtid_e', kp.hoejtid_e(), 'tider', jsonb_build_object('uge', kp.tider()->'uge', 'datoer', kp.tider()->'datoer'),
    'besked', (select jsonb_build_object('id', id, 'tekst_da', offentlig->>'tekst_da', 'tekst_en', offentlig->>'tekst_en') from public.kp_indhold where type = 'besked' and offentlig->>'start' <= kp.idag()::text and offentlig->>'slut' >= kp.idag()::text order by aendret desc limit 1),
    'l', (select coalesce(jsonb_object_agg(type, l), '{}') from (select type, jsonb_agg(jsonb_strip_nulls(offentlig) || jsonb_build_object('id', id) order by case when type = 'nyhed' then offentlig->>'dato' end desc, case when type = 'historie' then offentlig->>'aar' end, raekke, oprettet) l
      from public.kp_indhold where offentlig is not null and type <> 'besked' and (type <> 'kampagne' or coalesce(offentlig->>'slut', '9999') >= kp.idag()::text) and (type <> 'nyhed' or offentlig->>'dato' <= kp.idag()::text) group by type) x)) $$;

revoke all on function kp.hoejtid_e(), public.adm_hoejtid(), public.adm_hoejtid_saet(text, jsonb), public.pub_indhold() from public, anon, authenticated;
grant execute on function public.adm_hoejtid(), public.adm_hoejtid_saet(text, jsonb) to authenticated;
grant execute on function public.pub_indhold() to anon, authenticated, service_role;
notify pgrst, 'reload schema';
