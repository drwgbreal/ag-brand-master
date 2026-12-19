-- =============================================================================
-- AG! — Brand Master Database Schema, RLS, Realtime & Storage Setup
-- Idempotent migration (safe to re-run).
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. TABLES
-- -----------------------------------------------------------------------------

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Personal Studio',
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  default_workspace_id uuid references public.workspaces(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.boards (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  parent_board_id uuid references public.boards(id) on delete cascade,
  title text not null default 'Untitled Board',
  slug text unique not null,
  template_type text not null default 'brand-mood-board',
  is_public boolean not null default false,
  share_mode text not null default 'full' check (share_mode in ('full', 'frames_only')),
  share_permission text not null default 'view' check (share_permission in ('view', 'comment', 'edit')),
  share_passcode_hash text,
  share_expires_at timestamptz,
  settings_json jsonb not null default '{"dotGrid": true, "snapToGrid": false, "lockLayout": false, "hidePrivateFrames": false}'::jsonb,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_boards_workspace on public.boards(workspace_id);
create index if not exists idx_boards_parent on public.boards(parent_board_id);
create index if not exists idx_boards_slug on public.boards(slug);

create table if not exists public.board_members (
  board_id uuid not null references public.boards(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'editor', 'commenter', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (board_id, user_id)
);

create table if not exists public.blocks (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards(id) on delete cascade,
  type text not null check (type in (
    'image', 'swatch', 'note', 'typography', 'logo_tester',
    'brief', 'subboard', 'frame', 'column', 'todo',
    'table', 'link', 'comment', 'file', 'drawing'
  )),
  x double precision not null default 0,
  y double precision not null default 0,
  width double precision not null default 280,
  height double precision not null default 200,
  z_index integer not null default 1,
  is_unsorted boolean not null default false,
  is_published boolean not null default false,
  is_deleted boolean not null default false,
  parent_frame_id uuid references public.blocks(id) on delete set null,
  content_json jsonb not null default '{}'::jsonb,
  style_json jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_blocks_board on public.blocks(board_id) where is_deleted = false;
create index if not exists idx_blocks_unsorted on public.blocks(board_id) where is_unsorted = true and is_deleted = false;

create table if not exists public.block_connections (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards(id) on delete cascade,
  from_block_id uuid not null references public.blocks(id) on delete cascade,
  to_block_id uuid not null references public.blocks(id) on delete cascade,
  label text,
  style_json jsonb not null default '{"stroke": "#71717A", "dashed": false, "arrow": true}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_connections_board on public.block_connections(board_id);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards(id) on delete cascade,
  block_id uuid references public.blocks(id) on delete cascade,
  author_id uuid references auth.users(id) on delete set null,
  author_name text,
  body text not null,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_comments_board on public.comments(board_id);

create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  board_id uuid references public.boards(id) on delete set null,
  storage_path text not null,
  public_url text not null,
  mime_type text not null,
  size_bytes bigint not null,
  source_type text not null default 'upload' check (source_type in ('upload', 'paste', 'url', 'arena', 'unsplash', 'pinterest')),
  source_url text,
  attribution_json jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_assets_board on public.assets(board_id);

create table if not exists public.integrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  encrypted_tokens_json text not null,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider)
);

create table if not exists public.api_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  token_hash text not null unique,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. TRIGGERS & HELPER FUNCTIONS
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_boards_updated_at on public.boards;
create trigger trg_boards_updated_at
  before update on public.boards
  for each row execute function public.set_updated_at();

drop trigger if exists trg_blocks_updated_at on public.blocks;
create trigger trg_blocks_updated_at
  before update on public.blocks
  for each row execute function public.set_updated_at();

drop trigger if exists trg_integrations_updated_at on public.integrations;
create trigger trg_integrations_updated_at
  before update on public.integrations
  for each row execute function public.set_updated_at();

-- Auto-create profile and default workspace when a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_workspace_id uuid;
begin
  insert into public.workspaces (name, owner_id)
  values (coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)) || '''s Studio', new.id)
  returning id into new_workspace_id;

  insert into public.profiles (id, email, full_name, avatar_url, default_workspace_id)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url',
    new_workspace_id
  )
  on conflict (id) do update
    set email = excluded.email,
        default_workspace_id = coalesce(public.profiles.default_workspace_id, excluded.default_workspace_id);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Auto-register creator as board owner in board_members.
create or replace function public.add_board_owner_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.board_members (board_id, user_id, role)
  values (new.id, new.created_by, 'owner')
  on conflict (board_id, user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_board_created_add_owner on public.boards;
create trigger on_board_created_add_owner
  after insert on public.boards
  for each row execute function public.add_board_owner_member();

-- Non-recursive SECURITY DEFINER helper functions for RLS policies.
create or replace function public.is_board_member(target_board_id uuid, allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.board_members bm
    where bm.board_id = target_board_id
      and bm.user_id = auth.uid()
      and bm.role = any(allowed_roles)
  ) or exists (
    select 1 from public.boards b
    join public.workspaces w on w.id = b.workspace_id
    where b.id = target_board_id
      and (b.created_by = auth.uid() or w.owner_id = auth.uid())
  );
$$;

create or replace function public.is_board_owner(target_board_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_board_member(target_board_id, array['owner']);
$$;

create or replace function public.is_public_board_readable(target_board_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.boards b
    where b.id = target_board_id
      and b.is_public = true
      and b.share_passcode_hash is null
      and (b.share_expires_at is null or b.share_expires_at > now())
  );
$$;

-- -----------------------------------------------------------------------------
-- 3. TABLE GRANTS & ROW LEVEL SECURITY (RLS) — STRICT PRIVATE BY DEFAULT
-- -----------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on
  public.workspaces,
  public.profiles,
  public.boards,
  public.board_members,
  public.blocks,
  public.block_connections,
  public.comments,
  public.assets,
  public.integrations,
  public.api_tokens
to authenticated;

grant select on
  public.boards,
  public.blocks,
  public.block_connections,
  public.comments
to anon;

grant insert on public.comments to anon;

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.boards enable row level security;
alter table public.board_members enable row level security;
alter table public.blocks enable row level security;
alter table public.block_connections enable row level security;
alter table public.comments enable row level security;
alter table public.assets enable row level security;
alter table public.integrations enable row level security;
alter table public.api_tokens enable row level security;

-- profiles
drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated" on public.profiles
  for select to authenticated using (true);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- workspaces
drop policy if exists "workspaces_owner_all" on public.workspaces;
create policy "workspaces_owner_all" on public.workspaces
  for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- boards
drop policy if exists "boards_select" on public.boards;
create policy "boards_select" on public.boards
  for select using (
    public.is_board_member(id, array['owner', 'editor', 'commenter', 'viewer'])
    or (
      is_public = true
      and share_passcode_hash is null
      and (share_expires_at is null or share_expires_at > now())
    )
  );

drop policy if exists "boards_insert" on public.boards;
create policy "boards_insert" on public.boards
  for insert to authenticated with check (
    created_by = auth.uid()
    and exists (select 1 from public.workspaces w where w.id = workspace_id and w.owner_id = auth.uid())
  );

drop policy if exists "boards_update" on public.boards;
create policy "boards_update" on public.boards
  for update to authenticated using (
    public.is_board_member(id, array['owner', 'editor'])
  ) with check (
    public.is_board_member(id, array['owner', 'editor'])
  );

drop policy if exists "boards_delete" on public.boards;
create policy "boards_delete" on public.boards
  for delete to authenticated using (public.is_board_owner(id));

-- board_members
drop policy if exists "board_members_select" on public.board_members;
create policy "board_members_select" on public.board_members
  for select to authenticated using (
    user_id = auth.uid() or public.is_board_member(board_id, array['owner', 'editor', 'commenter', 'viewer'])
  );

drop policy if exists "board_members_manage" on public.board_members;
create policy "board_members_manage" on public.board_members
  for all to authenticated using (public.is_board_owner(board_id)) with check (public.is_board_owner(board_id));

-- blocks
drop policy if exists "blocks_select" on public.blocks;
create policy "blocks_select" on public.blocks
  for select using (
    public.is_board_member(board_id, array['owner', 'editor', 'commenter', 'viewer'])
    or (public.is_public_board_readable(board_id) and is_deleted = false and is_unsorted = false)
  );

drop policy if exists "blocks_insert" on public.blocks;
create policy "blocks_insert" on public.blocks
  for insert to authenticated with check (
    public.is_board_member(board_id, array['owner', 'editor'])
  );

drop policy if exists "blocks_update" on public.blocks;
create policy "blocks_update" on public.blocks
  for update to authenticated using (
    public.is_board_member(board_id, array['owner', 'editor'])
  ) with check (
    public.is_board_member(board_id, array['owner', 'editor'])
  );

drop policy if exists "blocks_delete" on public.blocks;
create policy "blocks_delete" on public.blocks
  for delete to authenticated using (
    public.is_board_member(board_id, array['owner', 'editor'])
  );

-- block_connections
drop policy if exists "connections_select" on public.block_connections;
create policy "connections_select" on public.block_connections
  for select using (
    public.is_board_member(board_id, array['owner', 'editor', 'commenter', 'viewer'])
    or public.is_public_board_readable(board_id)
  );

drop policy if exists "connections_write" on public.block_connections;
create policy "connections_write" on public.block_connections
  for all to authenticated using (
    public.is_board_member(board_id, array['owner', 'editor'])
  ) with check (
    public.is_board_member(board_id, array['owner', 'editor'])
  );

-- comments
drop policy if exists "comments_select" on public.comments;
create policy "comments_select" on public.comments
  for select using (
    public.is_board_member(board_id, array['owner', 'editor', 'commenter', 'viewer'])
    or public.is_public_board_readable(board_id)
  );

drop policy if exists "comments_insert" on public.comments;
create policy "comments_insert" on public.comments
  for insert with check (
    public.is_board_member(board_id, array['owner', 'editor', 'commenter'])
    or exists (
      select 1 from public.boards b
      where b.id = board_id
        and b.is_public = true
        and b.share_passcode_hash is null
        and b.share_permission in ('comment', 'edit')
        and (b.share_expires_at is null or b.share_expires_at > now())
    )
  );

drop policy if exists "comments_update" on public.comments;
create policy "comments_update" on public.comments
  for update to authenticated using (
    author_id = auth.uid() or public.is_board_member(board_id, array['owner', 'editor'])
  );

drop policy if exists "comments_delete" on public.comments;
create policy "comments_delete" on public.comments
  for delete to authenticated using (
    author_id = auth.uid() or public.is_board_owner(board_id)
  );

-- assets
drop policy if exists "assets_select" on public.assets;
create policy "assets_select" on public.assets
  for select to authenticated using (
    created_by = auth.uid()
    or (board_id is not null and public.is_board_member(board_id, array['owner', 'editor', 'commenter', 'viewer']))
    or exists (select 1 from public.workspaces w where w.id = workspace_id and w.owner_id = auth.uid())
  );

drop policy if exists "assets_insert" on public.assets;
create policy "assets_insert" on public.assets
  for insert to authenticated with check (
    created_by = auth.uid()
    and exists (select 1 from public.workspaces w where w.id = workspace_id and w.owner_id = auth.uid())
  );

drop policy if exists "assets_delete" on public.assets;
create policy "assets_delete" on public.assets
  for delete to authenticated using (
    created_by = auth.uid()
    or exists (select 1 from public.workspaces w where w.id = workspace_id and w.owner_id = auth.uid())
  );

-- integrations (strictly per-user)
drop policy if exists "integrations_own" on public.integrations;
create policy "integrations_own" on public.integrations
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- api_tokens (strictly per-user)
drop policy if exists "api_tokens_own" on public.api_tokens;
create policy "api_tokens_own" on public.api_tokens
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- -----------------------------------------------------------------------------
-- 4. REALTIME PUBLICATION
-- -----------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'blocks') then
      alter publication supabase_realtime add table public.blocks;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'block_connections') then
      alter publication supabase_realtime add table public.block_connections;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'comments') then
      alter publication supabase_realtime add table public.comments;
    end if;
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- 5. STORAGE BUCKET: ag-assets
-- -----------------------------------------------------------------------------
-- Note on CORS for HTML5 <canvas> palette extraction & PNG/PDF exports:
-- Supabase Storage public buckets serve `Access-Control-Allow-Origin: *` on
-- GET/HEAD requests by default. If you front Storage with a custom domain or CDN,
-- ensure the following headers are returned on `ag-assets` objects:
--   Access-Control-Allow-Origin: * (or your NEXT_PUBLIC_APP_URL)
--   Access-Control-Allow-Methods: GET, HEAD, OPTIONS
--   Access-Control-Allow-Headers: Range, Content-Type
--   Access-Control-Expose-Headers: Content-Length, Content-Range, ETag
-- This prevents tainted-canvas errors when running Extract Palette or Export.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'ag-assets',
  'ag-assets',
  true,
  26214400, -- 25 MB bucket cap (API enforces 15 MB max for images)
  array[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml', 'image/avif',
    'application/pdf', 'application/zip', 'text/plain', 'text/csv', 'application/json',
    'video/mp4', 'video/quicktime', 'video/webm',
    'font/woff', 'font/woff2', 'font/ttf', 'font/otf'
  ]
)
on conflict (id) do update set
  public = true,
  file_size_limit = 26214400;

drop policy if exists "ag_assets_public_read" on storage.objects;
create policy "ag_assets_public_read" on storage.objects
  for select using (bucket_id = 'ag-assets');

drop policy if exists "ag_assets_authenticated_upload" on storage.objects;
create policy "ag_assets_authenticated_upload" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'ag-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "ag_assets_owner_delete" on storage.objects;
create policy "ag_assets_owner_delete" on storage.objects
  for delete to authenticated using (
    bucket_id = 'ag-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
