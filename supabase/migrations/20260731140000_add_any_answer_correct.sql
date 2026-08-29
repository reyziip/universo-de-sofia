-- Suporte a perguntas "sem resposta errada" (ex.: melhores lembranças),
-- onde qualquer opção escolhida deve contar como correta.
alter table questions
  add column any_answer_correct boolean not null default false;
