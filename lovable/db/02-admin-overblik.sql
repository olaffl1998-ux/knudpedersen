-- ADMIN TRIN 2: tal til forsiden, gennemgang af produkter og tælling af fejl.
-- Kræver 01-admin.sql. Kan køres igen uden at ændre data.

-- ------------------------------------------------------------------ tabeller
-- Hvornår er et produkt sidst gennemgået? produkt_id er det samme id som i sidens produktliste
create table if not exists public.kp_produkt_gennemgang (
  produkt_id text primary key check (length(produkt_id) between 3 and 200),
  gennemgaaet timestamptz not null default now(),
  af uuid
);
-- Fejl på serveren: kun sted og fejlkode, aldrig kundeoplysninger
create table if not exists public.kp_fejl (
  id bigint generated always as identity primary key,
  tid timestamptz not null default now(),
  sted text not null check (length(sted) <= 80),
  kode text not null default '' check (length(kode) <= 80)
);
create index if not exists kp_fejl_tid on public.kp_fejl (tid desc);

alter table public.kp_produkt_gennemgang enable row level security;
alter table public.kp_fejl enable row level security;
revoke all on public.kp_produkt_gennemgang, public.kp_fejl from anon, authenticated;
grant select on public.kp_produkt_gennemgang, public.kp_fejl to authenticated;
drop policy if exists "Efter rettighed" on public.kp_produkt_gennemgang;
create policy "Efter rettighed" on public.kp_produkt_gennemgang for select to authenticated using ((select kp.har('produkter', 'se')));
drop policy if exists "Kun fuld adgang" on public.kp_fejl;
create policy "Kun fuld adgang" on public.kp_fejl for select to authenticated using ((select kp.fuld()));

-- ------------------------------------------------------------------ forsiden
-- Kører med brugerens egne rettigheder (security invoker), så row level security også gælder for tallene.
-- Områder, rollen ikke må se, er null og nævnes ikke på siden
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
    'gennemgaaet', case when kp.har('produkter','se') then (select coalesce(jsonb_agg(g.produkt_id), '[]'::jsonb) from public.kp_produkt_gennemgang g where g.gennemgaaet > now() - interval '90 days') end,
    'maaPris', kp.har('priser','se'),
    'fejl', case when kp.fuld() then (select count(*) from public.kp_fejl f where f.tid > now() - interval '24 hours') end);
end $$;

create or replace function public.adm_produkt_gennemgaaet(p_id text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform kp.kraev(kp.har('produkter', 'rediger'), 'Du har ikke adgang til at ændre produkter');
  insert into public.kp_produkt_gennemgang (produkt_id, gennemgaaet, af) values (p_id, now(), (kp.jwt()->>'sub')::uuid)
  on conflict (produkt_id) do update set gennemgaaet = excluded.gennemgaaet, af = excluded.af;
end $$;

-- Kun for serveren
create or replace function public.srv_fejl(p_sted text, p_kode text) returns void language sql security definer set search_path = '' as
$$ insert into public.kp_fejl (sted, kode) values (left(coalesce(p_sted, ''), 80), left(coalesce(p_kode, ''), 80)) $$;

revoke all on function public.adm_overblik(), public.adm_produkt_gennemgaaet(text), public.srv_fejl(text, text) from public, anon, authenticated;
grant execute on function public.adm_overblik(), public.adm_produkt_gennemgaaet(text) to authenticated;
grant execute on function public.srv_fejl(text, text) to service_role;
notify pgrst, 'reload schema';
