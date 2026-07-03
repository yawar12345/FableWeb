-- FableCRM schema. Run once against the Supabase project.

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  email text,
  company text,
  type text,
  created_at timestamptz not null default now()
);

alter table public.contacts enable row level security;

drop policy if exists "contacts_own_rows" on public.contacts;
create policy "contacts_own_rows" on public.contacts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.deals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  stage text not null default 'Lead'
    check (stage in ('Lead', 'Contacted', 'Proposal', 'Won', 'Lost')),
  created_at timestamptz not null default now()
);

alter table public.deals enable row level security;

drop policy if exists "deals_own_rows" on public.deals;
create policy "deals_own_rows" on public.deals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
