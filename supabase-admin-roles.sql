-- In Supabase zuerst ausführen. Ersetze den Platzhalter mit deinem @Benutzernamen.
alter table public.profiles
  add column if not exists is_admin boolean not null default false;

update public.profiles
set is_admin = true
where username = 'DEIN_BENUTZERNAME';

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
