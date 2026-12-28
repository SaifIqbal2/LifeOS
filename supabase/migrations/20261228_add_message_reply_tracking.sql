alter table public.messages
  add column if not exists handled_by text not null default 'system',
  add column if not exists needs_attention boolean not null default false;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'messages_handled_by_check'
      and conrelid = 'public.messages'::regclass
  ) then
    alter table public.messages
      add constraint messages_handled_by_check
      check (handled_by in ('ai', 'manual', 'system'));
  end if;
end $$;
