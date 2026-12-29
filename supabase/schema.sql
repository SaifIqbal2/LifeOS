create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  owner_name text not null default 'Owner',
  estimator_system_prompt text not null default '',
  reply_style_prompt text not null default 'Reply clearly, calmly, and concisely.',
  max_discount_percent numeric(5,2) not null default 15,
  default_extension_days integer not null default 2,
  working_hours_json jsonb not null default '{}'::jsonb,
  fixed_blocks_json jsonb not null default '[]'::jsonb,
  budgetpro_sync_enabled boolean not null default false,
  budgetpro_api_url text,
  updated_at timestamptz not null default now()
);

create table if not exists public.devices (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null unique default gen_random_uuid(),
  name text not null,
  device_type text not null check (device_type in ('phone','laptop','watch','iot','other')),
  capabilities jsonb not null default '[]'::jsonb,
  status text not null default 'offline' check (status in ('online','offline')),
  last_seen_at timestamptz,
  device_token_hash text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.device_commands (
  id uuid primary key default gen_random_uuid(),
  device_id uuid not null references public.devices(device_id) on delete cascade,
  command_type text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending','sent','executed','failed')),
  result jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.channels (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  label text not null,
  is_enabled boolean not null default true,
  config jsonb not null default '{}'::jsonb
);

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  handle text not null,
  channel_key text not null references public.channels(key),
  contact_type text not null default 'unknown' check (contact_type in ('friend','client','ignored','unknown')),
  notes text,
  auto_reply_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  unique(handle, channel_key)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  device_id uuid references public.devices(device_id) on delete set null,
  contact_id uuid references public.contacts(id) on delete set null,
  sender_name text not null default '',
  channel_key text not null references public.channels(key),
  direction text not null check (direction in ('in','out','inbound','outbound','incoming','outgoing','sent')),
  message_type text not null default 'text' check (message_type in ('text','voice','document','image')),
  content text not null default '',
  is_group boolean not null default false,
  media_url text,
  handled_by text not null default 'system' check (handled_by in ('ai','manual','system')),
  confidence_score numeric(4,3),
  needs_attention boolean not null default false,
  is_read boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  timestamp timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  task_number bigint unique not null,
  budgetpro_task_id text,
  contact_id uuid references public.contacts(id),
  title text not null,
  client_name text not null default '',
  brief text,
  estimated_hours numeric(6,2),
  budget_amount numeric(12,2),
  advance_paid numeric(12,2) not null default 0,
  date_received date not null default current_date,
  due_date date,
  negotiation_count integer not null default 0,
  status text not null default 'negotiating' check (status in ('negotiating','received','in_progress','completed','paid')),
  local_folder_path text,
  local_folder_created boolean not null default false,
  budgetpro_sync_status text not null default 'pending' check (budgetpro_sync_status in ('pending','synced','failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.task_files (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  file_name text not null,
  storage_path text not null,
  public_url text,
  uploaded_by text not null check (uploaded_by in ('client','owner')),
  created_at timestamptz not null default now()
);

create table if not exists public.schedule_blocks (
  id uuid primary key default gen_random_uuid(),
  task_id uuid references public.tasks(id) on delete cascade,
  title text not null,
  block_date date not null,
  start_time time not null,
  end_time time not null,
  block_type text not null default 'work' check (block_type in ('work','routine','personal','blocked')),
  status text not null default 'planned' check (status in ('planned','done','shifted')),
  notes text
);

create table if not exists public.daily_habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_date date not null default current_date,
  workout_done boolean not null default false,
  hydration_done boolean not null default false,
  study_done boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (user_id, habit_date)
);

alter table public.profiles enable row level security;
alter table public.devices enable row level security;
alter table public.device_commands enable row level security;
alter table public.channels enable row level security;
alter table public.contacts enable row level security;
alter table public.messages enable row level security;
alter table public.tasks enable row level security;
alter table public.task_files enable row level security;
alter table public.schedule_blocks enable row level security;
alter table public.daily_habits enable row level security;

create policy "single owner profiles" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);

do $$ begin
  if not exists (select 1 from pg_policies where policyname = 'authenticated owner devices') then
    create policy "authenticated owner devices" on public.devices for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
  end if;
  if not exists (select 1 from pg_policies where policyname = 'authenticated owner commands') then
    create policy "authenticated owner commands" on public.device_commands for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
  end if;
  if not exists (select 1 from pg_policies where policyname = 'authenticated owner channels') then
    create policy "authenticated owner channels" on public.channels for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
  end if;
  if not exists (select 1 from pg_policies where policyname = 'authenticated owner contacts') then
    create policy "authenticated owner contacts" on public.contacts for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
  end if;
  if not exists (select 1 from pg_policies where policyname = 'authenticated owner messages') then
    create policy "authenticated owner messages" on public.messages for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
  end if;
  if not exists (select 1 from pg_policies where policyname = 'authenticated owner tasks') then
    create policy "authenticated owner tasks" on public.tasks for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
  end if;
  if not exists (select 1 from pg_policies where policyname = 'authenticated owner task files') then
    create policy "authenticated owner task files" on public.task_files for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
  end if;
  if not exists (select 1 from pg_policies where policyname = 'authenticated owner schedule') then
    create policy "authenticated owner schedule" on public.schedule_blocks for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
  end if;
  if not exists (select 1 from pg_policies where policyname = 'owners manage their daily habits') then
    create policy "owners manage their daily habits" on public.daily_habits for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
  end if;
end $$;

insert into public.channels (key, label, is_enabled) values
  ('whatsapp','WhatsApp',true), ('whatsapp_business','WhatsApp Business',true), ('telegram','Telegram',false),
  ('email','Email',false), ('instagram','Instagram',false),
  ('slack','Slack',false)
on conflict (key) do nothing;

insert into storage.buckets (id, name, public)
values ('lifeos-media','lifeos-media',false)
on conflict (id) do update set public = excluded.public;

do $$ declare table_name text;
begin
  foreach table_name in array array['messages','tasks','device_commands','schedule_blocks','devices','daily_habits']
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = table_name
    ) then
      execute format('alter publication supabase_realtime add table public.%I', table_name);
    end if;
  end loop;
end $$;
