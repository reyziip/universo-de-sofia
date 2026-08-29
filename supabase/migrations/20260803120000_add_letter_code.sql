-- Código secreto escrito na carta física: sem ele, a imagem/transcrição
-- da carta não são liberadas (mesmo padrão de hash dos demais códigos).
alter table final_letters
  add column code_hash text;
