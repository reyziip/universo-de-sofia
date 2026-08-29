-- Painel de Sessões e Auditoria (ADMIN → Configurações → Sessões).
--
-- Duas tabelas novas, além da já existente `sessions` (que continua
-- guardando só o progresso da experiência — capítulo atual, peças,
-- presentes — e não é tocada por esta migração):
--
-- `session_devices` — um registro por sessão (1:1 com `sessions`, mesma
-- chave primária) com as informações técnicas do dispositivo/visitante
-- (dispositivo, navegador, IP, resolução, idioma, timezone, página de
-- entrada) e o carimbo de última atividade, usado para calcular se a
-- sessão está ativa/abandonada.
--
-- `session_events` — log cronológico de todos os eventos da jornada
-- (capítulo aberto, resposta de quiz, tentativa de presente, etc.),
-- consultado para montar a timeline e os números do dashboard.
--
-- `admin_audit_access_log` — só tentativas de entrar na área "Sessões"
-- (sucesso/falha), para auditoria e proteção contra força bruta. Nunca
-- guarda a senha em si, nem em hash — só o resultado da tentativa.
--
-- Mesma convenção de segurança já usada em todo o projeto: RLS ligado,
-- sem nenhuma policy — só a service role (usada exclusivamente em rotas
-- de API do servidor) consegue ler ou escrever. Nenhum código do
-- navegador jamais fala com o Supabase diretamente.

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

-- Ações do próprio admin dentro da área Sessões (seção 28 do pedido):
-- abriu a área, viu uma sessão, excluiu uma/várias/todas, exportou,
-- mudou a retenção. Nunca guarda a senha administrativa.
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

-- Índices para as consultas reais do painel (seção 19/20 do pedido):
-- listar/filtrar sessões por visitante, status (via last_event_at) e
-- montar a timeline de uma sessão específica em ordem cronológica sem
-- varrer a tabela inteira.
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

alter table session_devices enable row level security;
alter table session_events enable row level security;
alter table admin_audit_access_log enable row level security;
alter table admin_audit_action_log enable row level security;

-- Retenção configurável dos dados de auditoria (seção 22 do pedido) —
-- guardada junto das demais configurações do site. NULL = manter
-- indefinidamente (padrão: comportamento atual do site, nada muda).
alter table site_settings
  add column session_retention_days int,
  add column session_retention_last_cleanup_at timestamptz;
