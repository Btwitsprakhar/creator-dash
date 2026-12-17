-- Paste all of this into Supabase > SQL Editor, then click Run. Running it again is safe.
create table if not exists public.site_content (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.site_media (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  data text not null,
  created_at timestamptz not null default now()
);
-- Nobody can read or change these tables from a browser. Only your website's server can.
alter table public.site_content enable row level security;
alter table public.site_media enable row level security;
revoke all on public.site_content, public.site_media from anon, authenticated;
grant select, insert, update, delete on public.site_content, public.site_media to service_role;
notify pgrst, 'reload schema';
