-- GRUNDTABELLER: bookinger, beskeder, nyhedsbrev og nyheder, som de så ud, før admin blev bygget.
-- Køres først i en tom database. Derefter 01 til 09 i rækkefølge. Kan køres igen uden at ændre data.
create table if not exists public.henvendelser (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  mode text not null check (mode in ('Booking','Besked')), name text not null check (char_length(name) between 1 and 200), email text not null,
  phone text check (char_length(phone) <= 40), purpose text check (char_length(purpose) <= 100), variant text check (char_length(variant) <= 20),
  date text check (char_length(date) <= 20), "time" text check (char_length("time") <= 10), subject text check (char_length(subject) <= 200),
  brand text check (char_length(brand) <= 100), message text check (char_length(message) <= 4000),
  details jsonb not null default '{}'::jsonb check (pg_column_size(details) <= 8000), status text not null default 'Ny'
);
create table if not exists public.nyhedsbrev (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  email text not null unique check (char_length(email) <= 200 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'), consent boolean not null check (consent)
);
create table if not exists public.nyheder (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(), type text not null default 'Nyhed' check (type in ('Arrangement','Nyhed','Kollektion')), titel text not null,
  dato date, tidspunkt text, tekst text, billede text, link text, publiceret boolean not null default false
);
-- Lukket fra starten. 01-admin.sql giver de rettigheder, der er brug for
alter table public.henvendelser enable row level security;
alter table public.nyhedsbrev enable row level security;
alter table public.nyheder enable row level security;
revoke all on public.henvendelser, public.nyhedsbrev, public.nyheder from anon, authenticated;
