/**
 * Conteúdo dos 4 presentes: pista, responsável e mensagem exibida após o
 * código ser validado. Não contém os códigos em si (esses são gerados
 * aleatoriamente pelo script de seed — ver scripts/seed-gifts.ts).
 *
 * Fonte: seções 4 e 22 do documento mestre. `location` para os presentes
 * 3 e 4 seguem como placeholders (seção 32) até serem definidos.
 */

export type GiftContent = {
  giftNumber: 1 | 2 | 3 | 4;
  responsiblePerson: string | null;
  locationType: "person" | "verbal_clue" | "inside_house";
  clue: string;
  location: string | null;
  unlockAfterChapter: number;
  messageAfterUnlock: string;
};

export const giftsContent: GiftContent[] = [
  {
    giftNumber: 1,
    responsiblePerson: "Helena",
    locationType: "person",
    clue:
      "Antes das músicas, dos livros, dos sonhos e das amizades, existia alguém cuidando da primeira página da sua história.\n\nProcure a pessoa que conheceu seu coração antes mesmo de você aprender a explicar o que sentia.",
    location: null,
    unlockAfterChapter: 1,
    messageAfterUnlock:
      "Helena esteve ao seu lado desde a primeira página desta história. Este presente é só mais uma prova disso.",
  },
  {
    giftNumber: 2,
    responsiblePerson: "Laura",
    locationType: "verbal_clue",
    clue:
      "Existem pessoas que conhecem nossas risadas antes mesmo de terminarmos uma frase.\n\nPessoas que guardam segredos, fases, histórias e versões de nós que poucas pessoas tiveram a chance de conhecer.\n\nPara encontrar a próxima parte, procure Helena.",
    location: null,
    unlockAfterChapter: 2,
    messageAfterUnlock:
      "Algumas amizades sabem exatamente onde procurar — e exatamente o que dizer no caminho.",
  },
  {
    giftNumber: 3,
    responsiblePerson: null,
    locationType: "inside_house",
    clue:
      "Dentro do lugar onde tantas partes da sua história foram vividas, existe algo esperando para ser encontrado.\n\nProcure onde [CHARADA_DO_PRESENTE_3].",
    location: "[LOCAL_DO_PRESENTE_3]",
    unlockAfterChapter: 3,
    messageAfterUnlock:
      "Nem tudo o que importa está escondido longe. Às vezes, está bem no meio da nossa própria história.",
  },
  {
    giftNumber: 4,
    responsiblePerson: "[MEU_NOME]",
    locationType: "verbal_clue",
    clue: "Procure quem criou esta experiência.",
    location: "[LOCAL_DO_PRESENTE_4]",
    unlockAfterChapter: 5,
    messageAfterUnlock:
      "Código reconhecido.\n\nVocê encontrou aquilo que não cabia dentro desta tela.",
  },
];
