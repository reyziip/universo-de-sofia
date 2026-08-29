-- Configurações globais de comportamento do site (não confundir com
-- "experiences", que guarda dados de conteúdo/data da festa) — linha
-- única, mesmo padrão de "experiences"/"final_letters". Controlada pela
-- nova aba "Configurações" do painel /admin.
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
  updated_at timestamptz not null default now()
);

alter table site_settings enable row level security;
-- Sem policies de propósito: só a service role (usada exclusivamente no
-- servidor) lê/grava isto, igual a todas as outras tabelas deste projeto.
