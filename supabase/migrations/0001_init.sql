create extension if not exists pgcrypto;

create table public.cost_centres (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  color text not null,
  monthly_budget numeric(12,2),
  sort_order int not null default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  storage_path text not null,
  mime_type text not null,
  original_name text,
  created_at timestamptz not null default now()
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  centre_id uuid references public.cost_centres(id) on delete set null,
  receipt_id uuid references public.receipts(id) on delete set null,
  vendor text not null,
  spent_on date not null,
  amount numeric(12,2) not null check (amount >= 0),
  currency text not null default 'MVR',
  category text not null default 'Other',
  note text,
  created_at timestamptz not null default now()
);
create index expenses_user_date on public.expenses (user_id, spent_on desc);
create index expenses_centre on public.expenses (centre_id);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null default '',
  receipt_id uuid references public.receipts(id) on delete set null,
  expense_id uuid references public.expenses(id) on delete set null,
  created_at timestamptz not null default now()
);
create index chat_user_created on public.chat_messages (user_id, created_at desc);

alter table public.cost_centres enable row level security;
alter table public.receipts enable row level security;
alter table public.expenses enable row level security;
alter table public.chat_messages enable row level security;

create policy "own rows" on public.cost_centres for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows" on public.receipts for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows" on public.expenses for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows" on public.chat_messages for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Private bucket for receipt files, one folder per user
insert into storage.buckets (id, name, public) values ('receipts', 'receipts', false)
on conflict (id) do nothing;

create policy "read own receipts" on storage.objects for select to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "upload own receipts" on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete own receipts" on storage.objects for delete to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);

-- First visit: give the signed-in user four starter centres.
-- Called from the app, so nothing is attached to auth.users and other apps
-- sharing this Supabase project are not affected.
create or replace function public.ensure_default_centres()
returns void language plpgsql security invoker set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  if exists (select 1 from public.cost_centres where user_id = auth.uid()) then return; end if;
  insert into public.cost_centres (user_id, name, color, sort_order) values
    (auth.uid(), 'Home',     '#1A8062', 1),
    (auth.uid(), 'Office',   '#3F76C4', 2),
    (auth.uid(), 'Centre 2', '#B26A00', 3),
    (auth.uid(), 'Centre 3', '#B13C8E', 4)
  on conflict (user_id, name) do nothing;
end $$;

revoke all on function public.ensure_default_centres() from public, anon;
grant execute on function public.ensure_default_centres() to authenticated;
