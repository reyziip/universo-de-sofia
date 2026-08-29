-- O Presente 4 (Kirari Momobami) foi adicionado como um QUINTO presente
-- (gift_number = 5) para não conflitar com o presente 4 já existente (a
-- foto final restaurada, essencial para o fluxo até a carta). A coluna
-- gift_number só permitia valores entre 1 e 4 — esta migração apenas
-- amplia esse limite para 5, sem alterar nenhum dado existente.
alter table gifts drop constraint gifts_gift_number_check;
alter table gifts add constraint gifts_gift_number_check check (gift_number between 1 and 5);
