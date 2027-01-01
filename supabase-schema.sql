create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  display_name text not null default '',
  avatar_url text,
  banner_url text,
  image_crops jsonb not null default '{}'::jsonb,
  status text not null default 'Unsichtbar'
    check (status in ('Unsichtbar', 'Online', 'Beschäftigt', 'Abwesend')),
  pronouns text default '',
  birthday date,
  discord_tag text default '',
  bio text not null default '',
  custom_html_css text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists pronouns text default '',
  add column if not exists birthday date,
  add column if not exists discord_tag text default '',
  add column if not exists image_crops jsonb not null default '{}'::jsonb,
  add column if not exists is_admin boolean not null default false;

alter table public.profiles
  alter column pronouns drop not null,
  alter column discord_tag drop not null;

create table if not exists public.rpgs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  folder_name text not null default 'Ohne Zuweisung',
  cover_url text,
  banner_url text,
  image_crops jsonb not null default '{}'::jsonb,
  description text not null default '',
  visibility text not null default 'private'
    constraint rpgs_visibility_check check (visibility in ('public', 'private')),
  age_rating text not null default 'SFW'
    constraint rpgs_age_rating_check check (age_rating in ('SFW', 'NSFW')),
  roles_public boolean not null default true,
  allow_frames boolean not null default true,
  info_html text not null default '',
  created_at timestamptz not null default now()
);

alter table public.rpgs
  add column if not exists cover_url text,
  add column if not exists banner_url text,
  add column if not exists visibility text not null default 'private',
  add column if not exists age_rating text not null default 'SFW',
  add column if not exists roles_public boolean not null default true,
  add column if not exists allow_frames boolean not null default true,
  add column if not exists info_html text not null default '',
  add column if not exists image_crops jsonb not null default '{}'::jsonb;

alter table public.rpgs
  drop constraint if exists rpgs_visibility_check,
  drop constraint if exists rpgs_age_rating_check,
  add constraint rpgs_visibility_check
    check (visibility in ('public', 'private')),
  add constraint rpgs_age_rating_check
    check (age_rating in ('SFW', 'NSFW'));

create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  title text not null default '',
  avatar_url text,
  image_crops jsonb not null default '{}'::jsonb,
  bio text not null default '',
  created_at timestamptz not null default now()
);

alter table public.characters
  add column if not exists main_image_url text,
  add column if not exists age text not null default '',
  add column if not exists gender text not null default '',
  add column if not exists accent_color text not null default '#60a5fa',
  add column if not exists writing_style text not null default 'ff',
  add column if not exists is_open boolean not null default false,
  add column if not exists html_bio text not null default '',
  add column if not exists image_crops jsonb not null default '{}'::jsonb;

create table if not exists public.frames (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  html_template text not null default '',
  preview_url text,
  created_at timestamptz not null default now()
);

alter table public.frames
  add column if not exists preview_url text;

create table if not exists public.rpg_posts (
  id uuid primary key default gen_random_uuid(),
  rpg_id uuid not null references public.rpgs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  character_id uuid references public.characters (id) on delete set null,
  frame_id uuid references public.frames (id) on delete set null,
  content text not null check (char_length(content) between 1 and 50000),
  rendered_html text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.rpg_members (
  rpg_id uuid not null references public.rpgs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (rpg_id, user_id)
);

create table if not exists public.rpg_roles (
  id uuid primary key default gen_random_uuid(),
  rpg_id uuid not null references public.rpgs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  character_id uuid references public.characters (id) on delete set null,
  name text not null check (char_length(name) between 1 and 120),
  title text not null default '',
  avatar_url text,
  bio text not null default '',
  is_open boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.rpg_roles
  add column if not exists main_image_url text,
  add column if not exists age text not null default '',
  add column if not exists gender text not null default '',
  add column if not exists accent_color text not null default '#60a5fa',
  add column if not exists writing_style text not null default 'ff',
  add column if not exists html_bio text not null default '',
  add column if not exists image_crops jsonb not null default '{}'::jsonb;

create table if not exists public.rpg_chapters (
  id uuid primary key default gen_random_uuid(),
  rpg_id uuid not null references public.rpgs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  description text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.rpg_ooc_messages (
  id uuid primary key default gen_random_uuid(),
  rpg_id uuid not null references public.rpgs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  content text not null check (char_length(content) between 1 and 10000),
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users (id) on delete cascade,
  receiver_id uuid not null references auth.users (id) on delete cascade,
  content text not null check (char_length(content) between 1 and 20000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint messages_not_self_addressed check (sender_id <> receiver_id)
);

alter table public.messages
  add column if not exists read_at timestamptz;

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

create table if not exists public.friendships (
  user_id uuid not null references auth.users (id) on delete cascade,
  friend_id uuid not null references public.profiles (id) on delete cascade,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  constraint friendships_not_self check (user_id <> friend_id)
);

create table if not exists public.bulletin_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  category text not null check (category in ('SFW', 'NSFW', 'PWP')),
  rpg_id uuid references public.rpgs (id) on delete set null,
  preview_url text,
  image_crops jsonb not null default '{}'::jsonb,
  content text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.dashboard_news (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references auth.users (id) on delete set null,
  title text not null check (char_length(title) between 1 and 120),
  date text not null check (char_length(date) between 1 and 80),
  text text not null check (char_length(text) between 1 and 5000),
  created_at timestamptz not null default now()
);

insert into public.dashboard_news (id, author_id, title, date, text)
values (
  '00000000-0000-4000-8000-000000000001',
  null,
  'Willkommen bei Lorelia',
  '31. Dezember 2026',
  'Willkommen in Lorelia. Entdecke deine RPGs, tausche dich in Community-Gruppen aus und halte deine Geschichten in deinem Vault bereit.'
)
on conflict (id) do nothing;

alter table public.bulletin_posts
  add column if not exists preview_url text,
  add column if not exists rpg_id uuid references public.rpgs (id) on delete set null,
  add column if not exists image_crops jsonb not null default '{}'::jsonb;

create index if not exists rpgs_user_folder_created_idx
  on public.rpgs (user_id, folder_name, created_at desc);
create index if not exists characters_user_created_idx
  on public.characters (user_id, created_at desc);
create index if not exists frames_user_created_idx
  on public.frames (user_id, created_at desc);
create index if not exists rpg_posts_rpg_created_idx
  on public.rpg_posts (rpg_id, created_at);
create index if not exists rpg_posts_user_created_idx
  on public.rpg_posts (user_id, created_at desc);
create index if not exists rpg_members_user_created_idx
  on public.rpg_members (user_id, created_at desc);
create index if not exists rpg_roles_rpg_open_created_idx
  on public.rpg_roles (rpg_id, is_open, created_at);
create unique index if not exists rpg_roles_rpg_character_unique_idx
  on public.rpg_roles (rpg_id, character_id)
  where character_id is not null;
create index if not exists rpg_chapters_rpg_position_idx
  on public.rpg_chapters (rpg_id, position, created_at);
create index if not exists rpg_ooc_messages_rpg_created_idx
  on public.rpg_ooc_messages (rpg_id, created_at);
create index if not exists messages_sender_created_idx
  on public.messages (sender_id, created_at desc);
create index if not exists messages_receiver_created_idx
  on public.messages (receiver_id, created_at desc);
create index if not exists messages_receiver_unread_idx
  on public.messages (receiver_id, read_at, created_at desc);
create index if not exists friendships_user_created_idx
  on public.friendships (user_id, created_at desc);
create index if not exists bulletin_posts_created_idx
  on public.bulletin_posts (created_at desc);
create index if not exists bulletin_posts_rpg_idx
  on public.bulletin_posts (rpg_id);
create index if not exists dashboard_news_created_idx
  on public.dashboard_news (created_at desc);

alter table public.profiles enable row level security;
alter table public.rpgs enable row level security;
alter table public.rpg_members enable row level security;
alter table public.rpg_roles enable row level security;
alter table public.rpg_chapters enable row level security;
alter table public.rpg_ooc_messages enable row level security;
alter table public.characters enable row level security;
alter table public.frames enable row level security;
alter table public.rpg_posts enable row level security;
alter table public.messages enable row level security;
alter table public.community_groups enable row level security;
alter table public.community_group_members enable row level security;
alter table public.community_group_messages enable row level security;
alter table public.friendships enable row level security;
alter table public.bulletin_posts enable row level security;
alter table public.dashboard_news enable row level security;

drop policy if exists profiles_read_authenticated on public.profiles;
create policy profiles_read_authenticated
  on public.profiles for select to authenticated
  using (true);
drop policy if exists profiles_insert_self on public.profiles;
create policy profiles_insert_self
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
drop policy if exists profiles_delete_self on public.profiles;
create policy profiles_delete_self
  on public.profiles for delete to authenticated
  using (id = (select auth.uid()));

drop policy if exists rpgs_owner_access on public.rpgs;
create policy rpgs_owner_access
  on public.rpgs for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
drop policy if exists rpgs_member_read on public.rpgs;
create policy rpgs_member_read
  on public.rpgs for select to authenticated
  using (
    exists (
      select 1
      from public.rpg_members
      where rpg_members.rpg_id = rpgs.id
        and rpg_members.user_id = (select auth.uid())
    )
  );
drop policy if exists rpgs_public_read on public.rpgs;
create policy rpgs_public_read
  on public.rpgs for select to authenticated
  using (visibility = 'public');

drop policy if exists rpg_members_select_self on public.rpg_members;
create policy rpg_members_select_self
  on public.rpg_members for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists rpg_members_insert_self_from_board on public.rpg_members;
create policy rpg_members_insert_self_from_board
  on public.rpg_members for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (
      exists (
        select 1
        from public.bulletin_posts
        where bulletin_posts.rpg_id = rpg_members.rpg_id
      )
      or exists (
        select 1
        from public.rpgs
        where rpgs.id = rpg_members.rpg_id
          and rpgs.visibility = 'public'
      )
    )
  );
drop policy if exists rpg_members_delete_self on public.rpg_members;
create policy rpg_members_delete_self
  on public.rpg_members for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists characters_owner_access on public.characters;
create policy characters_owner_access
  on public.characters for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists frames_owner_access on public.frames;
create policy frames_owner_access
  on public.frames for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists rpg_roles_read_visible on public.rpg_roles;
create policy rpg_roles_read_visible
  on public.rpg_roles for select to authenticated
  using (
    exists (
      select 1
      from public.rpgs
      where rpgs.id = rpg_roles.rpg_id
        and (
          rpgs.user_id = (select auth.uid())
          or exists (
            select 1
            from public.rpg_members
            where rpg_members.rpg_id = rpgs.id
              and rpg_members.user_id = (select auth.uid())
          )
          or (rpgs.visibility = 'public' and rpgs.roles_public)
        )
    )
  );
drop policy if exists rpg_roles_insert_member on public.rpg_roles;
create policy rpg_roles_insert_member
  on public.rpg_roles for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.rpgs
      where rpgs.id = rpg_roles.rpg_id
        and (
          rpgs.user_id = (select auth.uid())
          or exists (
            select 1
            from public.rpg_members
            where rpg_members.rpg_id = rpgs.id
              and rpg_members.user_id = (select auth.uid())
          )
        )
    )
    and (
      character_id is null
      or exists (
        select 1
        from public.characters
        where characters.id = rpg_roles.character_id
          and characters.user_id = (select auth.uid())
      )
    )
  );
drop policy if exists rpg_roles_update_self on public.rpg_roles;
create policy rpg_roles_update_self
  on public.rpg_roles for update to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.rpgs
      where rpgs.id = rpg_roles.rpg_id
        and (
          rpgs.user_id = (select auth.uid())
          or exists (
            select 1
            from public.rpg_members
            where rpg_members.rpg_id = rpgs.id
              and rpg_members.user_id = (select auth.uid())
          )
        )
    )
  )
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.rpgs
      where rpgs.id = rpg_roles.rpg_id
        and (
          rpgs.user_id = (select auth.uid())
          or exists (
            select 1
            from public.rpg_members
            where rpg_members.rpg_id = rpgs.id
              and rpg_members.user_id = (select auth.uid())
          )
        )
    )
  );
drop policy if exists rpg_chapters_read_access on public.rpg_chapters;
create policy rpg_chapters_read_access
  on public.rpg_chapters for select to authenticated
  using (
    exists (
      select 1
      from public.rpgs
      where rpgs.id = rpg_chapters.rpg_id
        and (
          rpgs.user_id = (select auth.uid())
          or rpgs.visibility = 'public'
          or exists (
            select 1
            from public.rpg_members
            where rpg_members.rpg_id = rpgs.id
              and rpg_members.user_id = (select auth.uid())
          )
        )
    )
  );
drop policy if exists rpg_chapters_insert_member on public.rpg_chapters;
create policy rpg_chapters_insert_member
  on public.rpg_chapters for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.rpgs
      where rpgs.id = rpg_chapters.rpg_id
        and (
          rpgs.user_id = (select auth.uid())
          or exists (
            select 1
            from public.rpg_members
            where rpg_members.rpg_id = rpgs.id
              and rpg_members.user_id = (select auth.uid())
          )
        )
    )
  );
drop policy if exists rpg_ooc_messages_member_access on public.rpg_ooc_messages;
drop policy if exists rpg_ooc_messages_read_member on public.rpg_ooc_messages;
create policy rpg_ooc_messages_read_member
  on public.rpg_ooc_messages for select to authenticated
  using (
    exists (
      select 1
      from public.rpgs
      where rpgs.id = rpg_ooc_messages.rpg_id
        and (
          rpgs.user_id = (select auth.uid())
          or exists (
            select 1
            from public.rpg_members
            where rpg_members.rpg_id = rpgs.id
              and rpg_members.user_id = (select auth.uid())
          )
        )
    )
  );
drop policy if exists rpg_ooc_messages_insert_member on public.rpg_ooc_messages;
create policy rpg_ooc_messages_insert_member
  on public.rpg_ooc_messages for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.rpgs
      where rpgs.id = rpg_ooc_messages.rpg_id
        and (
          rpgs.user_id = (select auth.uid())
          or exists (
            select 1
            from public.rpg_members
            where rpg_members.rpg_id = rpgs.id
              and rpg_members.user_id = (select auth.uid())
          )
        )
    )
  );

drop policy if exists rpg_posts_read_authenticated on public.rpg_posts;
drop policy if exists rpg_posts_read_members on public.rpg_posts;
create policy rpg_posts_read_members
  on public.rpg_posts for select to authenticated
  using (
    exists (
      select 1
      from public.rpgs
      where rpgs.id = rpg_posts.rpg_id
        and (
          rpgs.user_id = (select auth.uid())
          or exists (
            select 1
            from public.rpg_members
            where rpg_members.rpg_id = rpgs.id
              and rpg_members.user_id = (select auth.uid())
          )
          or rpgs.visibility = 'public'
        )
    )
  );
drop policy if exists rpg_posts_insert_owner on public.rpg_posts;
create policy rpg_posts_insert_owner
  on public.rpg_posts for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.rpgs
      where rpgs.id = rpg_posts.rpg_id
        and (
          rpgs.user_id = (select auth.uid())
          or exists (
            select 1
            from public.rpg_members
            where rpg_members.rpg_id = rpgs.id
              and rpg_members.user_id = (select auth.uid())
          )
        )
        and (frame_id is null or rpgs.allow_frames)
    )
    and (
      character_id is null
      or exists (
        select 1
        from public.characters
        where characters.id = rpg_posts.character_id
          and characters.user_id = (select auth.uid())
      )
    )
    and (
      frame_id is null
      or exists (
        select 1
        from public.frames
        where frames.id = rpg_posts.frame_id
          and frames.user_id = (select auth.uid())
      )
    )
  );

drop policy if exists messages_participant_read on public.messages;
create policy messages_participant_read
  on public.messages for select to authenticated
  using (
    sender_id = (select auth.uid())
    or receiver_id = (select auth.uid())
  );
drop policy if exists messages_sender_insert on public.messages;
create policy messages_sender_insert
  on public.messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
  );
drop policy if exists messages_sender_delete on public.messages;
create policy messages_sender_delete
  on public.messages for delete to authenticated
  using (sender_id = (select auth.uid()));
drop policy if exists messages_recipient_mark_read on public.messages;
create policy messages_recipient_mark_read
  on public.messages for update to authenticated
  using (receiver_id = (select auth.uid()))
  with check (receiver_id = (select auth.uid()));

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

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles as profile
    where profile.id = (select auth.uid())
      and profile.is_admin
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

create or replace function public.set_profile_admin(
  p_username text,
  p_is_admin boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  target_username text := btrim(p_username, '@ ');
  target_id uuid;
  target_is_admin boolean;
  admin_count bigint;
begin
  if actor_id is null or not public.is_admin() then
    raise exception using errcode = '42501', message = 'Admin-Rechte erforderlich.';
  end if;
  lock table public.profiles in share row exclusive mode;
  if not public.is_admin() then
    raise exception using errcode = '42501', message = 'Admin-Rechte erforderlich.';
  end if;

  if target_username = '' or p_is_admin is null then
    raise exception using errcode = '22023', message = 'Benutzername und Admin-Status sind erforderlich.';
  end if;

  select profile.id, profile.is_admin
  into target_id, target_is_admin
  from public.profiles as profile
  where profile.username = target_username;
  if not found then
    raise exception using errcode = 'P0002', message = 'Profil nicht gefunden.';
  end if;

  if not p_is_admin and target_id = actor_id then
    raise exception using errcode = '42501', message = 'Eigene Admin-Rechte können nicht entfernt werden.';
  end if;
  if not p_is_admin and target_is_admin then
    select count(*) into admin_count
    from public.profiles as profile
    where profile.is_admin;
    if admin_count <= 1 then
      raise exception using errcode = '42501', message = 'Der letzte Admin kann nicht entfernt werden.';
    end if;
  end if;

  update public.profiles
  set is_admin = p_is_admin
  where id = target_id;
end;
$$;
revoke all on function public.set_profile_admin(text, boolean) from public;
grant execute on function public.set_profile_admin(text, boolean) to authenticated;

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
        and (community_groups.is_public or community_groups.owner_id = (select auth.uid()) or exists (
          select 1 from public.community_group_members
          where community_group_members.group_id = community_groups.id
            and community_group_members.user_id = (select auth.uid())
        ))
    )
  );
drop policy if exists community_group_messages_insert_member on public.community_group_messages;
create policy community_group_messages_insert_member
  on public.community_group_messages for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.community_groups
      where community_groups.id = community_group_messages.group_id
        and (community_groups.is_public or community_groups.owner_id = (select auth.uid()) or exists (
          select 1 from public.community_group_members
          where community_group_members.group_id = community_groups.id
            and community_group_members.user_id = (select auth.uid())
        ))
    )
  );

drop policy if exists friendships_owner_access on public.friendships;
create policy friendships_owner_access
  on public.friendships for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and friend_id <> (select auth.uid())
  );

drop policy if exists bulletin_posts_read_all on public.bulletin_posts;
create policy bulletin_posts_read_all
  on public.bulletin_posts for select to anon, authenticated
  using (true);
drop policy if exists bulletin_posts_insert_self on public.bulletin_posts;
create policy bulletin_posts_insert_self
  on public.bulletin_posts for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (
      rpg_id is null
      or exists (
        select 1
        from public.rpgs
        where rpgs.id = bulletin_posts.rpg_id
          and rpgs.user_id = (select auth.uid())
      )
    )
  );
drop policy if exists bulletin_posts_update_self on public.bulletin_posts;
create policy bulletin_posts_update_self
  on public.bulletin_posts for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (
      rpg_id is null
      or exists (
        select 1
        from public.rpgs
        where rpgs.id = bulletin_posts.rpg_id
          and rpgs.user_id = (select auth.uid())
      )
    )
  );
drop policy if exists bulletin_posts_delete_self on public.bulletin_posts;
create policy bulletin_posts_delete_self
  on public.bulletin_posts for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists dashboard_news_read_authenticated on public.dashboard_news;
create policy dashboard_news_read_authenticated
  on public.dashboard_news for select to authenticated
  using (true);
drop policy if exists dashboard_news_insert_author_or_admin on public.dashboard_news;
drop policy if exists dashboard_news_insert_admin on public.dashboard_news;
create policy dashboard_news_insert_admin
  on public.dashboard_news for insert to authenticated
  with check (public.is_admin());
drop policy if exists dashboard_news_update_author_or_admin on public.dashboard_news;
drop policy if exists dashboard_news_update_admin on public.dashboard_news;
create policy dashboard_news_update_admin
  on public.dashboard_news for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());
drop policy if exists dashboard_news_delete_author_or_admin on public.dashboard_news;
drop policy if exists dashboard_news_delete_admin on public.dashboard_news;
create policy dashboard_news_delete_admin
  on public.dashboard_news for delete to authenticated
  using (public.is_admin());

revoke insert, update on public.profiles from authenticated;
grant select, delete on public.profiles to authenticated;
grant insert (
  id, username, display_name, avatar_url, banner_url, image_crops, status,
  pronouns, birthday, discord_tag, bio, custom_html_css
) on public.profiles to authenticated;
grant update (
  id, username, display_name, avatar_url, banner_url, image_crops, status,
  pronouns, birthday, discord_tag, bio, custom_html_css
) on public.profiles to authenticated;
grant select, insert, update, delete on public.rpgs to authenticated;
grant select, insert, delete on public.rpg_members to authenticated;
grant select, insert, update on public.rpg_roles to authenticated;
grant select, insert on public.rpg_chapters to authenticated;
grant select, insert on public.rpg_ooc_messages to authenticated;
grant select, insert, update, delete on public.characters to authenticated;
grant select, insert, update, delete on public.frames to authenticated;
grant select, insert on public.rpg_posts to authenticated;
grant select, insert, delete on public.messages to authenticated;
grant update (read_at) on public.messages to authenticated;
grant select, insert, update, delete on public.friendships to authenticated;
grant select, insert, update on public.community_groups to authenticated;
grant select, insert on public.community_group_members to authenticated;
grant select, insert on public.community_group_messages to authenticated;
grant select on public.bulletin_posts to anon, authenticated;
grant insert, update, delete on public.bulletin_posts to authenticated;
grant select, insert, update, delete on public.dashboard_news to authenticated;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
  safe_username text;
  new_display_name text;
begin
  base_username := coalesce(
    nullif(new.raw_user_meta_data ->> 'username', ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'lorelia'
  );
  safe_username := regexp_replace(lower(base_username), '[^a-z0-9_.-]', '', 'g');
  if safe_username = '' then
    safe_username := 'lorelia';
  end if;
  new_display_name := coalesce(
    nullif(new.raw_user_meta_data ->> 'display_name', ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Lorelia'
  );

  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    left(safe_username, 48) || '_' || substr(replace(new.id::text, '-', ''), 1, 12),
    new_display_name
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
