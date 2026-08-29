-- Pista do local onde a carta física está escondida (seção 18).
alter table final_letters
  add column location_clue text not null default '';
