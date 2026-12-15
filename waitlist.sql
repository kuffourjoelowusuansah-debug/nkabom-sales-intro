-- Nkabom Sales intro site: waitlist table for Supabase.
-- Run this once in the Supabase SQL editor (it can be the same project as the app).
-- Visitors can ADD themselves to the list, but nobody can read the list
-- from the browser. You read it in the Supabase dashboard (Table editor).

create table if not exists public.waitlist (
  id             uuid primary key default gen_random_uuid(),
  created_at     timestamptz not null default now(),
  name           text not null check (char_length(name) between 1 and 80),
  phone          text not null check (phone ~ '^\+233[0-9]{9}$'),
  shop_name      text check (char_length(shop_name) <= 80),
  shop_type      text not null check (shop_type in ('container', 'provision', 'minimart', 'supermarket')),
  location       text check (char_length(location) <= 80),
  daily_sales    text check (char_length(daily_sales) <= 40),
  current_method text check (char_length(current_method) <= 60),
  source         text check (char_length(source) <= 40),
  contacted      boolean not null default false
);

-- One sign-up per phone number (a repeat sign-up returns 409, which the site treats as "already on the list").
create unique index if not exists waitlist_phone_key on public.waitlist (phone);

alter table public.waitlist enable row level security;

drop policy if exists "Anyone can join the waitlist" on public.waitlist;
create policy "Anyone can join the waitlist"
  on public.waitlist
  for insert
  to anon, authenticated
  with check (contacted = false);

-- No select/update/delete policies: the public anon key cannot read or change the list.
