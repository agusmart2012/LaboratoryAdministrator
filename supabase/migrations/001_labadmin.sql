-- Schema opcional si conectás Supabase / Lovable Cloud
-- La app actual funciona con localStorage sin backend.
-- Podés pedirle a Lovable: "conectá este SQL a Supabase y migrá el storage"

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  role text not null default 'user',
  created_at timestamptz not null default now()
);

create table if not exists public.doctors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text,
  phone text,
  clinic text,
  notes text,
  active boolean not null default true,
  user_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.work_types (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  base_price numeric,
  estimated_days int,
  active boolean not null default true,
  user_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  patient_name text not null,
  description text,
  status text not null default 'PENDIENTE',
  priority text not null default 'NORMAL',
  received_at timestamptz not null default now(),
  due_date timestamptz,
  delivered_at timestamptz,
  price numeric,
  tooth_numbers text,
  shade text,
  notes text,
  doctor_id uuid references public.doctors(id),
  work_type_id uuid references public.work_types(id),
  user_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  type text not null default 'INFO',
  read boolean not null default false,
  link text,
  user_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('income', 'expense')),
  amount numeric not null check (amount > 0),
  category text not null,
  description text not null,
  date timestamptz not null default now(),
  payment_method text,
  notes text,
  job_id uuid references public.jobs(id) on delete set null,
  doctor_id uuid references public.doctors(id) on delete set null,
  user_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.doctors enable row level security;
alter table public.work_types enable row level security;
alter table public.jobs enable row level security;
alter table public.notifications enable row level security;
alter table public.transactions enable row level security;

create policy "profiles own" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "doctors own" on public.doctors for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "work_types own" on public.work_types for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "jobs own" on public.jobs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "notifications own" on public.notifications for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "transactions own" on public.transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
