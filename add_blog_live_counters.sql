-- Live blog counters (already applied to the Supabase project on 21 Dec 2026).
-- Adds two atomic counter functions; nothing existing is changed.
-- Used by /api/blogs/[id]/view and /api/blogs/[id]/like.

create or replace function public.blog_add_view(p_id uuid)
returns integer
language sql
set search_path = public
as $$
  update public.blogs
     set view_count = coalesce(view_count, 0) + 1
   where id = p_id
  returning view_count;
$$;

create or replace function public.blog_add_like(p_id uuid, p_delta integer)
returns integer
language sql
set search_path = public
as $$
  update public.blogs
     set like_count = greatest(0, coalesce(like_count, 0) + sign(p_delta)::integer)
   where id = p_id
  returning like_count;
$$;

grant execute on function public.blog_add_view(uuid) to anon, authenticated;
grant execute on function public.blog_add_like(uuid, integer) to anon, authenticated;
