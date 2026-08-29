/**
 * Conteúdo REAL do quiz: perguntas, alternativas e a resposta correta em
 * texto puro. Usado apenas pelo script de seed (server-side) para gerar
 * os hashes salvos no banco — nunca deve ser importado por um componente
 * "use client" nem por uma rota que responde ao navegador.
 *
 * Fonte: seções 8 a 11 e 13 do documento mestre. A pergunta 4 do
 * Capítulo 5 usa conteúdo temporário (seção 32) — substitua por algo mais
 * pessoal quando surgir uma ideia.
 */

export type QuizOption = {
  id: string;
  label: string;
};

export type QuizQuestionContent = {
  orderIndex: number;
  prompt: string;
  options: QuizOption[];
  correctOptionId: string;
  /** Quando true, qualquer opção escolhida conta como correta (ex.: "qual sua melhor lembrança de nós?"). */
  anyAnswerCorrect?: boolean;
};

export type QuizChapterContent = {
  orderIndex: number;
  title: string;
  introText: string;
  outroText: string;
  questions: QuizQuestionContent[];
};

export const chaptersContent: QuizChapterContent[] = [
  {
    orderIndex: 1,
    title: "A Princesa Desta História",
    introText:
      "Entre sereias, castelos, sonhos e sapatinhos de cristal, existem histórias que sempre fizeram parte do universo de Sofia.\n\nMas, para mim, nenhuma princesa é tão especial quanto ela.",
    outroText:
      "Talvez eu não possa lhe entregar um castelo.\n\nMas posso tentar criar um dia em que você se sinta tão especial quanto merece.",
    questions: [
      {
        orderIndex: 1,
        prompt: "Quais são as quatro princesas favoritas de Sofia?",
        options: [
          { id: "a", label: "Ariel, Cinderela, Aurora e Tiana" },
          { id: "b", label: "Branca de Neve, Bela, Jasmine e Rapunzel" },
          { id: "c", label: "Ariel, Bela, Mérida e Elsa" },
          { id: "d", label: "Cinderela, Aurora, Bela e Moana" },
        ],
        correctOptionId: "a",
      },
      {
        orderIndex: 2,
        prompt: "Qual das Princesas perdeu um sapatinho de cristal?",
        options: [
          { id: "a", label: "Ariel" },
          { id: "b", label: "Cinderela" },
          { id: "c", label: "Aurora" },
          { id: "d", label: "Tiana" },
        ],
        correctOptionId: "b",
      },
      {
        orderIndex: 3,
        prompt: "Qual delas desejava conhecer o mundo humano?",
        options: [
          { id: "a", label: "Ariel" },
          { id: "b", label: "Cinderela" },
          { id: "c", label: "Aurora" },
          { id: "d", label: "Tiana" },
        ],
        correctOptionId: "a",
      },
      {
        orderIndex: 4,
        prompt: "Qual opção não está entre as princesas favoritas de Sofia?",
        options: [
          { id: "a", label: "Cinderela" },
          { id: "b", label: "Tiana" },
          { id: "c", label: "Bela" },
          { id: "d", label: "Ariel" },
        ],
        correctOptionId: "c",
      },
    ],
  },
  {
    orderIndex: 2,
    title: "A Trilha Sonora de Sofia",
    introText:
      "Algumas pessoas passam pela nossa vida como uma música qualquer.\n\nOutras se tornam aquela canção que nunca queremos parar de ouvir.\n\nSofia se tornou parte da trilha sonora de muitas das minhas melhores lembranças.",
    outroText: "",
    questions: [
      {
        orderIndex: 1,
        prompt: "Qual é a cantora favorita de Sofia?",
        options: [
          { id: "a", label: "Ariana Grande" },
          { id: "b", label: "Taylor Swift" },
          { id: "c", label: "Billie Eilish" },
          { id: "d", label: "Selena Gomez" },
        ],
        correctOptionId: "b",
      },
      {
        orderIndex: 2,
        prompt: "Qual é o grupo de K-pop favorito dela?",
        options: [
          { id: "a", label: "BTS" },
          { id: "b", label: "Blackpink" },
          { id: "c", label: "Dreamcatcher" },
          { id: "d", label: "Twice" },
        ],
        correctOptionId: "c",
      },
      {
        orderIndex: 3,
        prompt: "Qual música/vídeo marcou sua adolescência?",
        options: [
          { id: "a", label: "Teen Idle — Skins Girls" },
          { id: "b", label: "Video Games — Lana Del Rey" },
          { id: "c", label: "Youth — Daughter" },
          { id: "d", label: "Motion Sickness — Phoebe Bridgers" },
        ],
        correctOptionId: "a",
      },
      {
        orderIndex: 4,
        prompt: "Qual combinação representa corretamente seus gostos musicais?",
        options: [
          { id: "a", label: "Ariana Grande + BTS" },
          { id: "b", label: "Taylor Swift + Dreamcatcher" },
          { id: "c", label: "Billie Eilish + Twice" },
          { id: "d", label: "Selena Gomez + Blackpink" },
        ],
        correctOptionId: "b",
      },
    ],
  },
  {
    orderIndex: 3,
    title: "Um Mundo Pintado de Lilás",
    introText:
      "Você gosta de coisas bonitas.\n\nMas talvez não perceba o quanto a sua existência também deixa a vida de outras pessoas mais bonita.\n\nPrincipalmente a minha.",
    outroText: "",
    questions: [
      {
        orderIndex: 1,
        prompt: "Qual é a cor favorita de Sofia?",
        options: [
          { id: "a", label: "Lilás" },
          { id: "b", label: "Vermelho" },
          { id: "c", label: "Verde" },
          { id: "d", label: "Amarelo" },
        ],
        correctOptionId: "a",
      },
      {
        orderIndex: 2,
        prompt: "Qual é sua flor favorita?",
        options: [
          { id: "a", label: "Rosa" },
          { id: "b", label: "Pervinca" },
          { id: "c", label: "Girassol" },
          { id: "d", label: "Orquídea" },
        ],
        correctOptionId: "b",
      },
      {
        orderIndex: 3,
        prompt: "Quais são suas marcas favoritas?",
        options: [
          { id: "a", label: "Dior, Chanel e Prada" },
          { id: "b", label: "Gucci, Versace e Fendi" },
          { id: "c", label: "Zara, Nike e Adidas" },
          { id: "d", label: "Louis Vuitton, Balenciaga e YSL" },
        ],
        correctOptionId: "a",
      },
      {
        orderIndex: 4,
        prompt: "Qual opção não pertence à estética dela?",
        options: [
          { id: "a", label: "Pérolas" },
          { id: "b", label: "Prata" },
          { id: "c", label: "Neon" },
          { id: "d", label: "Lilás" },
        ],
        correctOptionId: "c",
      },
    ],
  },
  {
    orderIndex: 4,
    title: "As Histórias Que Vivem Nela",
    introText:
      "Você parece carregar um pouco de cada história que ama.\n\nIntensidade, arte, delicadeza, mistério e imaginação.\n\nTalvez seja por isso que conhecer você seja como descobrir uma história nova.\n\nSempre existe mais alguma coisa especial esperando na próxima página.",
    outroText: "",
    questions: [
      {
        orderIndex: 1,
        prompt: "Qual é o filme favorito dela?",
        options: [
          { id: "a", label: "A Noiva Cadáver" },
          { id: "b", label: "O Estranho Mundo de Jack" },
          { id: "c", label: "Coraline" },
          { id: "d", label: "Frankenweenie" },
        ],
        correctOptionId: "a",
      },
      {
        orderIndex: 2,
        prompt: "Qual é o livro favorito dela?",
        options: [
          { id: "a", label: "Orgulho e Preconceito" },
          { id: "b", label: "O Morro dos Ventos Uivantes" },
          { id: "c", label: "Jane Eyre" },
          { id: "d", label: "Drácula" },
        ],
        correctOptionId: "b",
      },
      {
        orderIndex: 3,
        prompt: "Qual é o anime favorito dela?",
        options: [
          { id: "a", label: "Kore wa Zombie Desu ka?" },
          { id: "b", label: "Death Note" },
          { id: "c", label: "Tokyo Ghoul" },
          { id: "d", label: "Fullmetal Alchemist" },
        ],
        correctOptionId: "a",
      },
      {
        orderIndex: 4,
        prompt: "Quais eram os cursos dos sonhos de infância dela?",
        options: [
          { id: "a", label: "Medicina e Direito" },
          { id: "b", label: "Cinema e Artes Visuais" },
          { id: "c", label: "Engenharia e Arquitetura" },
          { id: "d", label: "Letras e História" },
        ],
        correctOptionId: "b",
      },
    ],
  },
  {
    orderIndex: 5,
    title: "Os Caminhos de Sofia",
    introText:
      "Todo dia, Sofia percorre caminhos.\n\nAlguns levam à faculdade.\n\nOutros levam para casa.\n\nE alguns fizeram nossas histórias se encontrarem.\n\nTalvez eu não saiba para onde todos os seus caminhos levarão.\n\nMas espero continuar presente em muitos deles.",
    outroText: "",
    questions: [
      {
        orderIndex: 1,
        prompt: "Qual ônibus Sofia mais utiliza para ir à faculdade?",
        options: [
          { id: "a", label: "Ipiranga" },
          { id: "b", label: "Tancredo Neves" },
          { id: "c", label: "Nova América" },
          { id: "d", label: "Liberdade I" },
          { id: "e", label: "Liberdade II" },
        ],
        correctOptionId: "a",
      },
      {
        orderIndex: 2,
        prompt: "Como e onde foi nossa primeira interação?",
        options: [
          { id: "a", label: "Nos conhecemos por acaso no refeitório do Ruy Barbosa." },
          {
            id: "b",
            label: "Samuel te apresentou para mim como você sendo amiga dele, no refeitório.",
          },
          {
            id: "c",
            label:
              "Eu te abordei na sala de aula enquanto você lia o livro O Assassinato No Expresso Oriente, logo te chamei para caminhar para te conhecer melhor.",
          },
          {
            id: "d",
            label:
              "Você me viu conversando com todos na sala de aula e decidiu me abordar enquanto eu fazia palhaçada na sala de vídeo.",
          },
        ],
        correctOptionId: "c",
      },
      {
        orderIndex: 3,
        prompt: "Qual é a sua melhor lembrança de nós dois?",
        options: [
          {
            id: "a",
            label:
              "Quando nós andávamos da escola até a rodoviária juntos. E você fazia questão de esperar meu ônibus chegar para ir embora.",
          },
          {
            id: "b",
            label:
              "Quando tiraram uma foto da minha cabeça e eu estava com uma falha capilar na nuca. E você criou o apelido Cálvaro, e virou moda.",
          },
          {
            id: "c",
            label:
              "Quando nós assistimos o filme de Five Nights at Freddy's logo após cancelar a viagem para Cumuruxatiba devido a tempestade, e logo em seguida fomos dormir.",
          },
          {
            id: "d",
            label:
              "Quando fomos para a praia pela primeira vez juntos, e você ficava me guiando pela praia por que eu não enxergava sem meus óculos.",
          },
          {
            id: "e",
            label:
              "Quando fomos no clube de piscina num dia caloroso e logo em seguida após chegarmos na casa de Dona Selma, fomos assistir A Casa do Dragão.",
          },
          {
            id: "f",
            label:
              "Quando íamos para a UPT juntos e ficávamos o caminho inteiro rindo. E na volta que era tarde, você sempre me abraçava forte por que eu tremia muito de frio (Foi em um desses dias que raptei o seu casaco amarelo).",
          },
        ],
        correctOptionId: "a",
        anyAnswerCorrect: true,
      },
      {
        // Conteúdo temporário — trocar por algo mais pessoal quando surgir
        // uma ideia (seção 32). "any_answer_correct" já deixa isso pronto
        // pra ser substituído sem travar o fluxo nem sobrar peça no quebra-cabeça.
        orderIndex: 4,
        prompt: "Se pudesse resumir o que sente por mim em uma palavra, qual seria?",
        options: [
          { id: "a", label: "Carinho" },
          { id: "b", label: "Admiração" },
          { id: "c", label: "Paixão" },
          { id: "d", label: "Gratidão" },
        ],
        correctOptionId: "a",
        anyAnswerCorrect: true,
      },
    ],
  },
];
