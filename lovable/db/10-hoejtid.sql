-- Højtidseffekter på hjemmesiden (jul, nytår, valentinsdag og påske). Kun Digital Arkitekt kan tænde og slukke dem
create or replace function kp.hoejtid() returns text language sql stable security definer set search_path = '' as
$$ select coalesce(kp.indstilling('hoejtid') #>> '{}', 'fra') $$;

create or replace function public.adm_hoejtid() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform kp.kraev(kp.har('teknik', 'se'), 'Kun Digital Arkitekt kan styre højtidseffekterne');
  return jsonb_build_object('valg', kp.hoejtid(), 'aendret', (select aendret from public.kp_indstillinger where noegle = 'hoejtid'));
end $$;
create or replace function public.adm_hoejtid_saet(p_valg text) returns void language plpgsql security definer set search_path = '' as $$
declare foer text := kp.hoejtid();
begin
  perform kp.kraev(kp.har('teknik', 'rediger'), 'Kun Digital Arkitekt kan styre højtidseffekterne');
  if p_valg is null or p_valg not in ('fra','auto','jul','nytaar','valentin','paaske') then raise exception 'Vælg en af effekterne'; end if;
  if p_valg = foer then return; end if;
  perform kp.saet('hoejtid', to_jsonb(p_valg));
  perform kp.skriv('højtidseffekt ændret', 'hoejtid', jsonb_build_object('foer', foer, 'efter', p_valg));
end $$;

-- Hjemmesiden får valget sammen med det øvrige indhold, så det skifter inden for få sekunder
create or replace function public.pub_indhold() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('startet', kp.indstilling('indhold_flyttet') is not null, 'hoejtid', kp.hoejtid(), 'tider', jsonb_build_object('uge', kp.tider()->'uge', 'datoer', kp.tider()->'datoer'),
    'besked', (select jsonb_build_object('id', id, 'tekst_da', offentlig->>'tekst_da', 'tekst_en', offentlig->>'tekst_en') from public.kp_indhold where type = 'besked' and offentlig->>'start' <= kp.idag()::text and offentlig->>'slut' >= kp.idag()::text order by aendret desc limit 1),
    'l', (select coalesce(jsonb_object_agg(type, l), '{}') from (select type, jsonb_agg(jsonb_strip_nulls(offentlig) || jsonb_build_object('id', id) order by case when type = 'nyhed' then offentlig->>'dato' end desc, case when type = 'historie' then offentlig->>'aar' end, raekke, oprettet) l
      from public.kp_indhold where offentlig is not null and type <> 'besked' and (type <> 'kampagne' or coalesce(offentlig->>'slut', '9999') >= kp.idag()::text) and (type <> 'nyhed' or offentlig->>'dato' <= kp.idag()::text) group by type) x)) $$;

revoke all on function kp.hoejtid(), public.adm_hoejtid(), public.adm_hoejtid_saet(text), public.pub_indhold() from public, anon, authenticated;
grant execute on function public.adm_hoejtid(), public.adm_hoejtid_saet(text) to authenticated;
grant execute on function public.pub_indhold() to anon, authenticated, service_role;
notify pgrst, 'reload schema';
