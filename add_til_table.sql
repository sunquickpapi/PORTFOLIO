-- "Today I Learned" lines for the dev diary (already applied to the Supabase project on 29 Dec 2026).
-- A new table; nothing existing is changed. Used by /api/til and the admin Snippets page.

create table if not exists public.til (
  id uuid primary key default gen_random_uuid(),
  learned_on date not null default current_date,
  text text not null,
  code text,
  lang text,
  created_at timestamptz not null default now()
);

alter table public.til enable row level security;
create policy "Allow full access for anon on til" on public.til
  for all to anon, authenticated using (true) with check (true);
