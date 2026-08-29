-- "O Universo de Sofia" — schema consolidado para um projeto Supabase NOVO.
-- Equivale a rodar todas as migrações em supabase/migrations/ em ordem,
-- MENOS as tabelas invite_tokens/admin_users (sistema de convite/Supabase
-- Auth já foi removido — nenhum código hoje as usa) e a coluna
-- sessions.invite_token_id. Já nasce com gift_number até 5.
--
-- Depois de rodar isto, o Claude restaura os dados do backup automaticamente
-- via a chave de service role — não precisa preencher nada manualmente aqui.

create extension if not exists pgcrypto;

create table experiences (
  id uuid primary key default gen_random_uuid(),
  sofia_name text not null default 'Sofia Vitória Apolônio Cavalcanti',
  birth_date date not null default '2006-09-01',
  party_date date not null default '2026-09-01',
  main_photo_url text,
  background_music_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table chapters (
  id uuid primary key default gen_random_uuid(),
  order_index int not null unique,
  title text not null,
  intro_text text not null default '',
  outro_text text not null default '',
  created_at timestamptz not null default now()
);

create table questions (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references chapters(id) on delete cascade,
  order_index int not null,
  prompt text not null,
  options jsonb not null,
  answer_hash text not null,
  any_answer_correct boolean not null default false,
  created_at timestamptz not null default now(),
  unique (chapter_id, order_index)
);

create table puzzle_pieces (
  id uuid primary key default gen_random_uuid(),
  piece_index int not null unique check (piece_index between 0 and 19),
  question_id uuid not null references questions(id) on delete cascade
);

create table gifts (
  id uuid primary key default gen_random_uuid(),
  gift_number int not null unique check (gift_number between 1 and 5),
  responsible_person text,
  location_type text not null check (location_type in ('person', 'verbal_clue', 'inside_house')),
  clue text not null default '',
  location text,
  code_hash text not null,
  unlock_after_chapter int not null,
  message_after_unlock text not null default '',
  created_at timestamptz not null default now()
);

create table sessions (
  id uuid primary key default gen_random_uuid(),
  current_chapter int not null default 1,
  correct_answers int not null default 0,
  unlocked_pieces int[] not null default '{}',
  unlocked_gifts int[] not null default '{}',
  helena_unlocked boolean not null default false,
  laura_unlocked boolean not null default false,
  nasa_selected_item_id uuid,
  final_photo_unlocked boolean not null default false,
  final_letter_unlocked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  question_id uuid not null references questions(id) on delete cascade,
  selected_option_id text not null,
  is_correct boolean not null,
  attempted_at timestamptz not null default now()
);

create table gift_unlocks (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  gift_id uuid not null references gifts(id) on delete cascade,
  attempts int not null default 0,
  unlocked_at timestamptz,
  last_attempt_at timestamptz,
  unique (session_id, gift_id)
);

create table nasa_items (
  id uuid primary key default gen_random_uuid(),
  order_index int not null unique,
  image_url text not null,
  object_name text not null,
  year int,
  description text not null default '',
  credit text not null default '',
  source_url text not null default ''
);

alter table sessions
  add constraint sessions_nasa_selected_item_fk
  foreign key (nasa_selected_item_id) references nasa_items(id);

create table pillar_messages (
  id uuid primary key default gen_random_uuid(),
  pillar text not null unique check (pillar in ('helena', 'laura')),
  message text not null default '',
  photo_url text,
  video_url text,
  audio_url text
);

create table final_letters (
  id uuid primary key default gen_random_uuid(),
  image_url text,
  transcript text not null default '',
  location_clue text not null default '',
  code_hash text,
  updated_at timestamptz not null default now()
);

create table site_settings (
  id uuid primary key default gen_random_uuid(),
  experience_active boolean not null default true,
  allow_new_sessions boolean not null default true,
  maintenance_mode boolean not null default false,
  maintenance_message text not null default 'Esta experiência está passando por alguns ajustes.',
  animations_enabled boolean not null default true,
  particles_enabled boolean not null default true,
  background_music_enabled boolean not null default false,
  particle_density numeric not null default 1.0 check (particle_density between 0 and 1),
  glow_intensity numeric not null default 1.0 check (glow_intensity between 0 and 1),
  parallax_intensity numeric not null default 1.0 check (parallax_intensity between 0 and 1),
  mobile_preset text not null default 'balanced'
    check (mobile_preset in ('performance', 'balanced', 'quality')),
  closing_button_delay_seconds int not null default 10
    check (closing_button_delay_seconds between 0 and 120),
  session_retention_days int,
  session_retention_last_cleanup_at timestamptz,
  updated_at timestamptz not null default now()
);

-- Painel de Sessões e Auditoria (ADMIN → Configurações → Sessões) — ver
-- supabase/migrations/20260828120000_add_session_audit_tracking.sql para
-- a documentação completa de cada tabela/índice.
create table session_devices (
  session_id uuid primary key references sessions(id) on delete cascade,
  visitor_id text not null,
  ip text,
  user_agent text,
  device_type text not null default 'unknown'
    check (device_type in ('mobile', 'tablet', 'desktop', 'unknown')),
  os text,
  browser text,
  screen_width int,
  screen_height int,
  language text,
  timezone text,
  entry_path text,
  last_event_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now()
);

create table session_events (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  visitor_id text,
  event_type text not null,
  chapter_order_index int,
  gift_number int,
  question_id uuid references questions(id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table admin_audit_access_log (
  id uuid primary key default gen_random_uuid(),
  success boolean not null,
  ip_hash text,
  created_at timestamptz not null default now()
);

create table admin_audit_action_log (
  id uuid primary key default gen_random_uuid(),
  action text not null
    check (action in (
      'AREA_OPENED', 'SESSION_VIEWED', 'SESSION_DELETED', 'SESSIONS_BULK_DELETED',
      'SESSIONS_ALL_DELETED', 'SESSIONS_EXPORTED', 'RETENTION_CHANGED'
    )),
  target text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index session_devices_visitor_id_idx on session_devices(visitor_id);
create index session_devices_last_event_at_idx on session_devices(last_event_at desc);
create index session_devices_created_at_idx on session_devices(created_at desc);
create index session_devices_device_type_idx on session_devices(device_type);

create index session_events_session_id_created_at_idx on session_events(session_id, created_at);
create index session_events_visitor_id_idx on session_events(visitor_id);
create index session_events_event_type_idx on session_events(event_type);
create index session_events_created_at_idx on session_events(created_at desc);
create index session_events_gift_number_idx on session_events(gift_number) where gift_number is not null;
create index session_events_chapter_idx on session_events(chapter_order_index) where chapter_order_index is not null;

create index admin_audit_access_log_created_at_idx on admin_audit_access_log(created_at desc);
create index admin_audit_action_log_created_at_idx on admin_audit_action_log(created_at desc);

-- RLS ligado, sem policies: só a service role (usada exclusivamente no
-- servidor) enxerga/edita estes dados — mesma convenção de todas as tabelas.
alter table experiences enable row level security;
alter table chapters enable row level security;
alter table questions enable row level security;
alter table puzzle_pieces enable row level security;
alter table gifts enable row level security;
alter table sessions enable row level security;
alter table answers enable row level security;
alter table gift_unlocks enable row level security;
alter table nasa_items enable row level security;
alter table pillar_messages enable row level security;
alter table final_letters enable row level security;
alter table site_settings enable row level security;
alter table session_devices enable row level security;
alter table session_events enable row level security;
alter table admin_audit_access_log enable row level security;
alter table admin_audit_action_log enable row level security;

create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger experiences_set_updated_at
  before update on experiences
  for each row execute function set_updated_at();

create trigger sessions_set_updated_at
  before update on sessions
  for each row execute function set_updated_at();

create trigger final_letters_set_updated_at
  before update on final_letters
  for each row execute function set_updated_at();
