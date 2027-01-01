-- RPG-Gesuche und Bewerbungen
-- Vorher supabase-schema.sql im Supabase SQL Editor ausführen.

create table if not exists public.rpg_requests (
  id uuid primary key default gen_random_uuid(),
  rpg_id uuid not null references public.rpgs (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  is_open boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rpg_requests_id_rpg_id_unique unique (id, rpg_id)
);

create table if not exists public.rpg_applications (
  id uuid primary key default gen_random_uuid(),
  rpg_id uuid not null references public.rpgs (id) on delete cascade,
  request_id uuid references public.rpg_requests (id) on delete cascade,
  role_id uuid references public.rpg_roles (id) on delete cascade,
  applicant_id uuid not null references auth.users (id) on delete cascade,
  character_id uuid references public.characters (id) on delete set null,
  character_name text,
  character_avatar_url text,
  proposed_character_name text
    check (proposed_character_name is null or char_length(proposed_character_name) between 1 and 120),
  message text not null default '' check (char_length(message) <= 2000),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rpg_applications_request_applicant_unique unique (request_id, applicant_id),
  constraint rpg_applications_parent_check
    check ((request_id is not null) <> (role_id is not null)),
  constraint rpg_applications_request_rpg_fkey
    foreign key (request_id, rpg_id)
    references public.rpg_requests (id, rpg_id)
    on delete cascade
);

alter table public.rpg_applications
  alter column request_id drop not null;
alter table public.rpg_applications
  add column if not exists role_id uuid references public.rpg_roles (id) on delete cascade;
do $$
begin
  if not exists (
    select 1
    from pg_catalog.pg_constraint
    where conname = 'rpg_applications_parent_check'
      and conrelid = 'public.rpg_applications'::regclass
  ) then
    alter table public.rpg_applications
      add constraint rpg_applications_parent_check
      check ((request_id is not null) <> (role_id is not null));
  end if;
end;
$$;

create table if not exists public.rpg_invites (
  rpg_id uuid primary key references public.rpgs (id) on delete cascade,
  token uuid not null unique default gen_random_uuid(),
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists rpg_requests_rpg_open_created_idx
  on public.rpg_requests (rpg_id, created_at)
  where is_open;
create index if not exists rpg_applications_rpg_status_created_idx
  on public.rpg_applications (rpg_id, status, created_at desc);
create unique index if not exists rpg_applications_role_applicant_unique_idx
  on public.rpg_applications (role_id, applicant_id)
  where role_id is not null;

alter table public.rpg_posts
  add column if not exists role_id uuid references public.rpg_roles (id) on delete set null;

create index if not exists rpg_posts_role_idx
  on public.rpg_posts (role_id)
  where role_id is not null;

create or replace function public.set_rpg_feature_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists rpg_requests_set_updated_at on public.rpg_requests;
create trigger rpg_requests_set_updated_at
  before update on public.rpg_requests
  for each row execute function public.set_rpg_feature_updated_at();

drop trigger if exists rpg_applications_set_updated_at on public.rpg_applications;
create trigger rpg_applications_set_updated_at
  before update on public.rpg_applications
  for each row execute function public.set_rpg_feature_updated_at();

alter table public.rpg_requests enable row level security;
alter table public.rpg_applications enable row level security;
alter table public.rpg_invites enable row level security;

create or replace function public.is_rpg_member(p_rpg_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.rpg_members
    where rpg_members.rpg_id = p_rpg_id
      and rpg_members.user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_rpg_member(uuid) from public;
grant execute on function public.is_rpg_member(uuid) to authenticated;

drop policy if exists rpg_roles_insert_member on public.rpg_roles;
create policy rpg_roles_insert_member
  on public.rpg_roles for insert to authenticated
  with check (
    exists (
      select 1
      from public.rpgs
      where rpgs.id = rpg_roles.rpg_id
        and (
          rpgs.user_id = (select auth.uid())
          or (
            rpg_roles.user_id = (select auth.uid())
            and public.is_rpg_member(rpg_roles.rpg_id)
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

create or replace function public.can_preserve_rpg_role_character(
  p_role_id uuid,
  p_character_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.rpg_roles as role
    join public.rpgs as rpg on rpg.id = role.rpg_id
    where role.id = p_role_id
      and role.character_id = p_character_id
      and rpg.user_id = (select auth.uid())
  );
$$;
revoke all on function public.can_preserve_rpg_role_character(uuid, uuid) from public;
grant execute on function public.can_preserve_rpg_role_character(uuid, uuid) to authenticated;

drop policy if exists rpg_roles_update_self on public.rpg_roles;
create policy rpg_roles_update_self
  on public.rpg_roles for update to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1
      from public.rpgs
      where rpgs.id = rpg_roles.rpg_id
        and rpgs.user_id = (select auth.uid())
    )
  )
  with check (
    (
      user_id = (select auth.uid())
      and exists (
        select 1
        from public.rpgs
        where rpgs.id = rpg_roles.rpg_id
          and (
            rpgs.user_id = (select auth.uid())
            or public.is_rpg_member(rpg_roles.rpg_id)
          )
      )
    )
    or exists (
      select 1
      from public.rpgs
      where rpgs.id = rpg_roles.rpg_id
        and rpgs.user_id = (select auth.uid())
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
    or public.can_preserve_rpg_role_character(rpg_roles.id, rpg_roles.character_id)
  );

create or replace function public.add_assigned_rpg_role_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not new.is_open then
    insert into public.rpg_members (rpg_id, user_id)
    values (new.rpg_id, new.user_id)
    on conflict (rpg_id, user_id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists rpg_roles_add_assigned_member on public.rpg_roles;
create trigger rpg_roles_add_assigned_member
  after insert or update of rpg_id, user_id, is_open on public.rpg_roles
  for each row execute function public.add_assigned_rpg_role_member();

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
          or public.is_rpg_member(rpg_posts.rpg_id)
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
      role_id is null
      or exists (
        select 1
        from public.rpg_roles
        where rpg_roles.id = rpg_posts.role_id
          and rpg_roles.rpg_id = rpg_posts.rpg_id
          and rpg_roles.user_id = (select auth.uid())
          and not rpg_roles.is_open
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

drop policy if exists rpg_members_select_self on public.rpg_members;
drop policy if exists rpg_members_select_self_or_rpg_owner on public.rpg_members;
drop policy if exists rpg_members_select_visible on public.rpg_members;
create policy rpg_members_select_visible
  on public.rpg_members for select to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_rpg_member(rpg_members.rpg_id)
    or exists (
      select 1
      from public.rpgs
      where rpgs.id = rpg_members.rpg_id
        and rpgs.user_id = (select auth.uid())
    )
  );

drop policy if exists rpg_requests_read_visible on public.rpg_requests;
create policy rpg_requests_read_visible
  on public.rpg_requests for select to authenticated
  using (
    exists (
      select 1
      from public.rpgs
      where rpgs.id = rpg_requests.rpg_id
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

drop policy if exists rpg_requests_insert_owner on public.rpg_requests;
create policy rpg_requests_insert_owner
  on public.rpg_requests for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and exists (
      select 1 from public.rpgs
      where rpgs.id = rpg_requests.rpg_id
        and rpgs.user_id = (select auth.uid())
    )
  );

drop policy if exists rpg_requests_update_owner on public.rpg_requests;
create policy rpg_requests_update_owner
  on public.rpg_requests for update to authenticated
  using (
    exists (
      select 1 from public.rpgs
      where rpgs.id = rpg_requests.rpg_id
        and rpgs.user_id = (select auth.uid())
    )
  )
  with check (
    created_by = (select auth.uid())
    and exists (
      select 1 from public.rpgs
      where rpgs.id = rpg_requests.rpg_id
        and rpgs.user_id = (select auth.uid())
    )
  );

drop policy if exists rpg_requests_delete_owner on public.rpg_requests;
create policy rpg_requests_delete_owner
  on public.rpg_requests for delete to authenticated
  using (
    exists (
      select 1 from public.rpgs
      where rpgs.id = rpg_requests.rpg_id
        and rpgs.user_id = (select auth.uid())
    )
  );

drop policy if exists rpg_applications_read_applicant_or_owner on public.rpg_applications;
create policy rpg_applications_read_applicant_or_owner
  on public.rpg_applications for select to authenticated
  using (
    applicant_id = (select auth.uid())
    or exists (
      select 1 from public.rpgs
      where rpgs.id = rpg_applications.rpg_id
        and rpgs.user_id = (select auth.uid())
    )
  );

drop policy if exists rpg_applications_insert_applicant on public.rpg_applications;
create policy rpg_applications_insert_applicant
  on public.rpg_applications for insert to authenticated
  with check (
    applicant_id = (select auth.uid())
    and status = 'pending'
    and (
      (
        character_id is not null
        and proposed_character_name is null
        and character_name is not null
        and exists (
          select 1 from public.characters
          where characters.id = rpg_applications.character_id
            and characters.user_id = (select auth.uid())
            and characters.name = rpg_applications.character_name
            and characters.avatar_url is not distinct from rpg_applications.character_avatar_url
        )
      )
      or (
        character_id is null
        and nullif(btrim(proposed_character_name), '') is not null
        and character_name is null
        and character_avatar_url is null
      )
    )
    and exists (
      select 1
      from public.rpgs
      where rpgs.id = rpg_applications.rpg_id
        and (
          rpgs.visibility = 'public'
          or public.is_rpg_member(rpgs.id)
        )
        and rpgs.user_id <> (select auth.uid())
        and (
          (
            rpg_applications.request_id is not null
            and rpg_applications.role_id is null
            and exists (
              select 1
              from public.rpg_requests
              where rpg_requests.id = rpg_applications.request_id
                and rpg_requests.rpg_id = rpg_applications.rpg_id
                and rpg_requests.is_open
            )
          )
          or (
            rpg_applications.request_id is null
            and rpg_applications.role_id is not null
            and exists (
              select 1
              from public.rpg_roles
              where rpg_roles.id = rpg_applications.role_id
                and rpg_roles.rpg_id = rpg_applications.rpg_id
                and rpg_roles.is_open
            )
          )
        )
    )
  );

create or replace function public.review_rpg_application(
  p_application_id uuid,
  p_accept boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  application_row public.rpg_applications%rowtype;
  rpg_owner_id uuid;
begin
  if p_accept is null then
    raise exception 'Bitte wähle Annehmen oder Ablehnen.';
  end if;

  select applications.*
    into application_row
  from public.rpg_applications as applications
  where applications.id = p_application_id
  for update;

  if not found then
    raise exception 'Bewerbung nicht gefunden.';
  end if;

  select rpgs.user_id
    into rpg_owner_id
  from public.rpgs
  where rpgs.id = application_row.rpg_id;

  if rpg_owner_id is distinct from (select auth.uid()) then
    raise exception 'Nur die Spielleitung kann diese Bewerbung bearbeiten.';
  end if;

  if application_row.status <> 'pending' then
    raise exception 'Diese Bewerbung wurde bereits bearbeitet.';
  end if;

  if p_accept then
    if application_row.character_id is null
      and nullif(pg_catalog.btrim(application_row.proposed_character_name), '') is null then
      raise exception 'Der ausgewählte Charakter ist nicht mehr verfügbar.';
    end if;

    if application_row.role_id is not null then
      update public.rpg_roles
      set is_open = false
      where id = application_row.role_id
        and rpg_id = application_row.rpg_id
        and is_open;
      if not found then
        raise exception 'Diese Rolle ist nicht mehr offen.';
      end if;
    end if;

    insert into public.rpg_members (rpg_id, user_id)
    values (application_row.rpg_id, application_row.applicant_id)
    on conflict (rpg_id, user_id) do nothing;

    if application_row.character_id is not null then
      if not exists (
        select 1
        from public.characters
        where characters.id = application_row.character_id
          and characters.user_id = application_row.applicant_id
      ) then
        raise exception 'Der ausgewählte Vault-Charakter existiert nicht mehr.';
      end if;

      if not exists (
        select 1
        from public.rpg_roles
        where rpg_roles.rpg_id = application_row.rpg_id
          and rpg_roles.character_id = application_row.character_id
      ) then
        insert into public.rpg_roles (
          rpg_id, user_id, character_id, name, title, main_image_url,
          avatar_url, image_crops, age, gender, accent_color,
          writing_style, html_bio, bio, is_open
        )
        select
          application_row.rpg_id, application_row.applicant_id,
          characters.id, characters.name, characters.title,
          characters.main_image_url, characters.avatar_url,
          characters.image_crops, characters.age, characters.gender,
          characters.accent_color, characters.writing_style,
          characters.html_bio, characters.bio, false
        from public.characters
        where characters.id = application_row.character_id
          and characters.user_id = application_row.applicant_id;
      end if;
    else
      insert into public.rpg_roles (
        rpg_id, user_id, name, is_open
      )
      values (
        application_row.rpg_id,
        application_row.applicant_id,
        pg_catalog.btrim(application_row.proposed_character_name),
        false
      );
    end if;
  end if;

  update public.rpg_applications
  set status = case when p_accept then 'accepted' else 'rejected' end
  where id = application_row.id;
end;
$$;

drop policy if exists rpg_invites_read_owner on public.rpg_invites;
create policy rpg_invites_read_owner
  on public.rpg_invites for select to authenticated
  using (
    exists (
      select 1 from public.rpgs
      where rpgs.id = rpg_invites.rpg_id
        and rpgs.user_id = (select auth.uid())
    )
  );

create or replace function public.get_or_create_rpg_invite(p_rpg_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  invite_token uuid;
begin
  if not exists (
    select 1 from public.rpgs
    where rpgs.id = p_rpg_id
      and rpgs.user_id = (select auth.uid())
  ) then
    raise exception 'Nur die Spielleitung kann einen Einladungslink erstellen.';
  end if;

  insert into public.rpg_invites (rpg_id, created_by)
  values (p_rpg_id, (select auth.uid()))
  on conflict (rpg_id) do update set rpg_id = excluded.rpg_id
  returning token into invite_token;
  return invite_token;
end;
$$;

create or replace function public.join_rpg_by_invite(p_token uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  invited_rpg_id uuid;
  current_user_id uuid := (select auth.uid());
begin
  if current_user_id is null then
    raise exception 'Zum Beitreten ist eine Anmeldung erforderlich.';
  end if;

  select rpg_invites.rpg_id
    into invited_rpg_id
  from public.rpg_invites
  where rpg_invites.token = p_token;

  if invited_rpg_id is null then
    raise exception 'Der Einladungslink ist ungültig.';
  end if;

  insert into public.rpg_members (rpg_id, user_id)
  values (invited_rpg_id, current_user_id)
  on conflict (rpg_id, user_id) do nothing;
  return invited_rpg_id;
end;
$$;

revoke all on function public.review_rpg_application(uuid, boolean) from public;
grant execute on function public.review_rpg_application(uuid, boolean) to authenticated;
revoke all on function public.get_or_create_rpg_invite(uuid) from public;
revoke all on function public.join_rpg_by_invite(uuid) from public;
grant execute on function public.get_or_create_rpg_invite(uuid) to authenticated;
grant execute on function public.join_rpg_by_invite(uuid) to authenticated;

grant select, insert, update, delete on public.rpg_requests to authenticated;
grant select, insert on public.rpg_applications to authenticated;
grant select on public.rpg_invites to authenticated;
