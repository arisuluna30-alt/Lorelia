-- Dashboard-Neuigkeiten: einmal in der Supabase SQL-Konsole ausführen.

create table if not exists public.dashboard_news (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references auth.users (id) on delete set null,
  title text not null check (char_length(title) between 1 and 120),
  date text not null check (char_length(date) between 1 and 80),
  text text not null check (char_length(text) between 1 and 5000),
  created_at timestamptz not null default now()
);

create index if not exists dashboard_news_created_idx
  on public.dashboard_news (created_at desc);

alter table public.dashboard_news enable row level security;

drop policy if exists dashboard_news_read_authenticated on public.dashboard_news;
create policy dashboard_news_read_authenticated
  on public.dashboard_news for select to authenticated
  using (true);

drop policy if exists dashboard_news_insert_author_or_admin on public.dashboard_news;
create policy dashboard_news_insert_author_or_admin
  on public.dashboard_news for insert to authenticated
  with check (
    author_id = (select auth.uid())
    or (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists dashboard_news_update_author_or_admin on public.dashboard_news;
create policy dashboard_news_update_author_or_admin
  on public.dashboard_news for update to authenticated
  using (
    author_id = (select auth.uid())
    or (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  )
  with check (
    author_id = (select auth.uid())
    or (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists dashboard_news_delete_author_or_admin on public.dashboard_news;
create policy dashboard_news_delete_author_or_admin
  on public.dashboard_news for delete to authenticated
  using (
    author_id = (select auth.uid())
    or (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

grant select, insert, update, delete on public.dashboard_news to authenticated;

insert into public.dashboard_news (id, author_id, title, date, text)
values (
  '00000000-0000-4000-8000-000000000001',
  null,
  'Willkommen bei Lorelia',
  '31. Dezember 2026',
  'Willkommen in Lorelia. Entdecke deine RPGs, tausche dich in Community-Gruppen aus und halte deine Geschichten in deinem Vault bereit.'
)
on conflict (id) do nothing;
