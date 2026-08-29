-- Abre o site ao público: uma sessão deixa de exigir um convite associado.
-- Sessões criadas por convite continuam funcionando normalmente; sessões
-- criadas por visita direta (ver proxy.ts) ficam com invite_token_id nulo.
alter table sessions
  alter column invite_token_id drop not null;
