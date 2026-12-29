insert into public.channels (key, label, is_enabled)
values ('whatsapp_business', 'WhatsApp Business', true)
on conflict (key) do update set label = excluded.label;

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

alter table public.daily_habits enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'daily_habits'
      and policyname = 'owners manage their daily habits'
  ) then
    create policy "owners manage their daily habits"
      on public.daily_habits
      for all
      to authenticated
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'daily_habits'
  ) then
    alter publication supabase_realtime add table public.daily_habits;
  end if;
end $$;
