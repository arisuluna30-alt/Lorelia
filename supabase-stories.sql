create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  description text not null default '' check (char_length(description) <= 3000),
  fandom text not null default '' check (char_length(fandom) <= 120),
  genre text not null default '' check (char_length(genre) <= 80),
  tags text[] not null default '{}',
  cover_url text check (cover_url is null or cover_url ~* '^https?://'),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.story_chapters (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories (id) on delete cascade,
  position integer not null check (position > 0),
  title text not null check (char_length(title) between 1 and 160),
  content text not null check (char_length(content) between 1 and 100000),
  content_format text not null default 'markdown'
    check (content_format in ('markdown', 'html')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (story_id, position),
  unique (id, story_id)
);

create table if not exists public.story_kudos (
  story_id uuid not null references public.stories (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (story_id, user_id)
);

create table if not exists public.story_comments (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories (id) on delete cascade,
  chapter_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  content text not null check (char_length(content) between 1 and 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint story_comments_chapter_story_fkey
    foreign key (chapter_id, story_id)
    references public.story_chapters (id, story_id)
    on delete cascade
);

create index if not exists stories_author_updated_idx
  on public.stories (author_id, updated_at desc);
create index if not exists stories_published_updated_idx
  on public.stories (updated_at desc)
  where is_published;
create index if not exists story_chapters_story_position_idx
  on public.story_chapters (story_id, position);
create index if not exists story_kudos_story_idx
  on public.story_kudos (story_id);
create index if not exists story_comments_chapter_created_idx
  on public.story_comments (chapter_id, created_at);

create or replace function public.set_stories_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists stories_set_updated_at on public.stories;
create trigger stories_set_updated_at
  before update on public.stories
  for each row execute function public.set_stories_updated_at();

drop trigger if exists story_chapters_set_updated_at on public.story_chapters;
create trigger story_chapters_set_updated_at
  before update on public.story_chapters
  for each row execute function public.set_stories_updated_at();

drop trigger if exists story_comments_set_updated_at on public.story_comments;
create trigger story_comments_set_updated_at
  before update on public.story_comments
  for each row execute function public.set_stories_updated_at();

alter table public.stories enable row level security;
alter table public.story_chapters enable row level security;
alter table public.story_kudos enable row level security;
alter table public.story_comments enable row level security;

drop policy if exists stories_read_published_or_owner on public.stories;
create policy stories_read_published_or_owner
  on public.stories for select to authenticated
  using (is_published or author_id = (select auth.uid()));

drop policy if exists stories_insert_owner on public.stories;
create policy stories_insert_owner
  on public.stories for insert to authenticated
  with check (author_id = (select auth.uid()));

drop policy if exists stories_update_owner on public.stories;
create policy stories_update_owner
  on public.stories for update to authenticated
  using (author_id = (select auth.uid()))
  with check (author_id = (select auth.uid()));

drop policy if exists stories_delete_owner on public.stories;
create policy stories_delete_owner
  on public.stories for delete to authenticated
  using (author_id = (select auth.uid()));

drop policy if exists story_chapters_read_published_or_owner on public.story_chapters;
create policy story_chapters_read_published_or_owner
  on public.story_chapters for select to authenticated
  using (
    exists (
      select 1
      from public.stories
      where stories.id = story_chapters.story_id
        and (stories.is_published or stories.author_id = (select auth.uid()))
    )
  );

drop policy if exists story_chapters_insert_owner on public.story_chapters;
create policy story_chapters_insert_owner
  on public.story_chapters for insert to authenticated
  with check (
    exists (
      select 1
      from public.stories
      where stories.id = story_chapters.story_id
        and stories.author_id = (select auth.uid())
    )
  );

drop policy if exists story_chapters_update_owner on public.story_chapters;
create policy story_chapters_update_owner
  on public.story_chapters for update to authenticated
  using (
    exists (
      select 1
      from public.stories
      where stories.id = story_chapters.story_id
        and stories.author_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.stories
      where stories.id = story_chapters.story_id
        and stories.author_id = (select auth.uid())
    )
  );

drop policy if exists story_chapters_delete_owner on public.story_chapters;
create policy story_chapters_delete_owner
  on public.story_chapters for delete to authenticated
  using (
    exists (
      select 1
      from public.stories
      where stories.id = story_chapters.story_id
        and stories.author_id = (select auth.uid())
    )
  );

drop policy if exists story_kudos_read_published on public.story_kudos;
create policy story_kudos_read_published
  on public.story_kudos for select to authenticated
  using (
    exists (
      select 1
      from public.stories
      where stories.id = story_kudos.story_id
        and stories.is_published
    )
  );

drop policy if exists story_kudos_insert_self on public.story_kudos;
create policy story_kudos_insert_self
  on public.story_kudos for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.stories
      where stories.id = story_kudos.story_id
        and stories.is_published
    )
  );

drop policy if exists story_kudos_delete_self on public.story_kudos;
create policy story_kudos_delete_self
  on public.story_kudos for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists story_comments_read_published_or_owner on public.story_comments;
create policy story_comments_read_published_or_owner
  on public.story_comments for select to authenticated
  using (
    exists (
      select 1
      from public.stories
      where stories.id = story_comments.story_id
        and (stories.is_published or stories.author_id = (select auth.uid()))
    )
  );

drop policy if exists story_comments_insert_published on public.story_comments;
create policy story_comments_insert_published
  on public.story_comments for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.stories
      where stories.id = story_comments.story_id
        and stories.is_published
    )
  );

drop policy if exists story_comments_update_self on public.story_comments;
create policy story_comments_update_self
  on public.story_comments for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.stories
      where stories.id = story_comments.story_id
        and stories.is_published
    )
  );

drop policy if exists story_comments_delete_self on public.story_comments;
create policy story_comments_delete_self
  on public.story_comments for delete to authenticated
  using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.stories to authenticated;
grant select, insert, update, delete on public.story_chapters to authenticated;
grant select, insert, delete on public.story_kudos to authenticated;
grant select, insert, update, delete on public.story_comments to authenticated;
