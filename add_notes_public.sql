-- Dev Notes public/private switch (already applied to the Supabase project on 29 Dec 2026).
-- Existing notes start public. Private notes: /api/notes sends visitors the title only.
alter table public.notes add column if not exists is_public boolean not null default true;
