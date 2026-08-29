-- "O Universo de Sofia" — schema inicial (Fase 3)
-- Ver secao 24 (tabelas), secao 22 (estrutura dos presentes) e secao 23
-- (seguranca de codigos) do documento mestre.
--
-- Toda tabela tem RLS habilitado e SEM policies: apenas a service role key
-- (usada exclusivamente nas rotas de API do servidor) enxerga estes dados.
-- O client (anon key) nunca deve ler respostas, codigos ou locais secretos.

create extension if not exists pgcrypto;

-- Config geral da experiencia (linha unica).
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

-- Um token por convite (QR Code). Guardamos apenas o hash, nunca o token puro.
create table invite_tokens (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  label text,
  is_rehearsal boolean not null default false,
  expires_at timestamptz,
  used_at timestamptz,
  created_at timestamptz not null default now()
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
  options jsonb not null, -- [{ "id": "a", "label": "Ariel" }, ...]
  answer_hash text not null,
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
  gift_number int not null unique check (gift_number between 1 and 4),
  responsible_person text, -- Helena / Laura / [MEU_NOME] / null
  location_type text not null check (location_type in ('person', 'verbal_clue', 'inside_house')),
  clue text not null default '',
  location text, -- ex.: [LOCAL_DO_PRESENTE_3], preenchido depois
  code_hash text not null,
  unlock_after_chapter int not null,
  message_after_unlock text not null default '',
  created_at timestamptz not null default now()
);

create table sessions (
  id uuid primary key default gen_random_uuid(),
  invite_token_id uuid not null unique references invite_tokens(id) on delete cascade,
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
  updated_at timestamptz not null default now()
);

-- Vincula um admin ao Supabase Auth (auth.users) em vez de reinventar
-- hashing de senha: quem faz login e existe aqui pode acessar /admin.
create table admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

-- RLS ligado, sem policies: só a service role (servidor) acessa.
alter table experiences enable row level security;
alter table invite_tokens enable row level security;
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
alter table admin_users enable row level security;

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
