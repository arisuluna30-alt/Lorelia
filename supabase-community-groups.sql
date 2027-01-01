-- Admin-Rollen zuerst mit supabase-admin-roles.sql einrichten.
-- Community-Gruppen: einmal in der Supabase SQL-Konsole ausführen.

create table if not exists public.community_groups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) on delete set null,
  name text not null check (char_length(name) between 1 and 80),
  color text not null default '#60a5fa',
  is_public boolean not null default true,
  is_system boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.community_group_members (
  group_id uuid not null references public.community_groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table if not exists public.community_group_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.community_groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  content text not null check (char_length(content) between 1 and 10000),
  created_at timestamptz not null default now()
);

insert into public.community_groups (id, name, color, is_public, is_system)
values
  ('10000000-0000-4000-8000-000000000001', 'Community Q&A', '#60a5fa', true, true),
  ('10000000-0000-4000-8000-000000000002', 'Plauderecke / Laberchat', '#f472b6', true, true),
  ('10000000-0000-4000-8000-000000000003', 'RPG-Ideenbörse', '#34d399', true, true)
on conflict (id) do update set
  name = excluded.name,
  color = excluded.color,
  is_public = true,
  is_system = true;

alter table public.community_groups enable row level security;
alter table public.community_group_members enable row level security;
alter table public.community_group_messages enable row level security;

-- SECURITY DEFINER avoids recursive RLS when group visibility checks membership.
create or replace function public.is_community_group_member(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.community_group_members as member
    where member.group_id = p_group_id
      and member.user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_community_group_member(uuid) from public;
grant execute on function public.is_community_group_member(uuid) to authenticated;

drop policy if exists community_groups_read on public.community_groups;
create policy community_groups_read
  on public.community_groups for select to authenticated
  using (
    is_public
    or owner_id = (select auth.uid())
    or public.is_community_group_member(community_groups.id)
  );

drop policy if exists community_groups_insert_self on public.community_groups;
create policy community_groups_insert_self
  on public.community_groups for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and not is_system
    and (not is_public or public.is_admin())
  );
drop policy if exists community_groups_update_owner on public.community_groups;
create policy community_groups_update_owner
  on public.community_groups for update to authenticated
  using (
    (owner_id = (select auth.uid()) and not is_system)
    or (is_public and public.is_admin())
  )
  with check (
    (owner_id = (select auth.uid()) and not is_system)
    or (is_public and public.is_admin())
  );

drop policy if exists community_group_members_read on public.community_group_members;
create policy community_group_members_read
  on public.community_group_members for select to authenticated
  using (
    exists (
      select 1 from public.community_groups
      where community_groups.id = community_group_members.group_id
        and (community_groups.is_public or community_groups.owner_id = (select auth.uid()) or community_group_members.user_id = (select auth.uid()))
    )
  );

drop policy if exists community_group_members_insert_owner on public.community_group_members;
create policy community_group_members_insert_owner
  on public.community_group_members for insert to authenticated
  with check (
    exists (
      select 1 from public.community_groups
      where community_groups.id = community_group_members.group_id
        and community_groups.owner_id = (select auth.uid())
    )
  );

drop policy if exists community_group_messages_read on public.community_group_messages;
create policy community_group_messages_read
  on public.community_group_messages for select to authenticated
  using (
    exists (
      select 1 from public.community_groups
      where community_groups.id = community_group_messages.group_id
        and (
          community_groups.is_public
          or community_groups.owner_id = (select auth.uid())
          or exists (
            select 1 from public.community_group_members
            where community_group_members.group_id = community_groups.id
              and community_group_members.user_id = (select auth.uid())
          )
        )
    )
  );

drop policy if exists community_group_messages_insert_member on public.community_group_messages;
create policy community_group_messages_insert_member
  on public.community_group_messages for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (
      exists (
        select 1 from public.community_groups
        where community_groups.id = community_group_messages.group_id
          and community_groups.is_public
      )
      or exists (
        select 1 from public.community_groups
        where community_groups.id = community_group_messages.group_id
          and community_groups.owner_id = (select auth.uid())
      )
      or exists (
        select 1 from public.community_group_members
        where community_group_members.group_id = community_group_messages.group_id
          and community_group_members.user_id = (select auth.uid())
      )
    )
  );

grant select, insert, update on public.community_groups to authenticated;
grant select, insert on public.community_group_members to authenticated;
grant select, insert on public.community_group_messages to authenticated;
