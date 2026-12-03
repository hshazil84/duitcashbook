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

-- Every new account starts with four centres
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.cost_centres (user_id, name, color, sort_order) values
    (new.id, 'Home',     '#1A8062', 1),
    (new.id, 'Office',   '#3F76C4', 2),
    (new.id, 'Centre 2', '#B26A00', 3),
    (new.id, 'Centre 3', '#B13C8E', 4);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
