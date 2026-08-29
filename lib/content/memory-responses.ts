/**
 * Mensagens pessoais reveladas depois que Sofia escolhe uma alternativa em
 * perguntas de Capítulo 5 que usam any_answer_correct — "Qual é a sua
 * melhor lembrança de nós dois?" e "Se pudesse resumir o que sente por mim
 * em uma palavra, qual seria?". Como nenhuma dessas respostas é secreta,
 * este arquivo pode ser importado por componentes "use client", diferente
 * de lib/content/server-only/quiz-content.ts.
 *
 * Chave = texto exato da alternativa (vindo de quiz-content.ts). Se uma
 * alternativa não tiver entrada aqui, nenhuma tela nova é exibida e o fluxo
 * segue como antes.
 */

export type MemoryResponse = {
  title: string;
  message: string;
};

const MEMORY_TITLE = "Deixa eu te contar uma coisa sobre esse dia...";
const FEELING_TITLE = "Posso te contar uma coisa?";

export const memoryResponses: Record<string, MemoryResponse> = {
  "Quando nós andávamos da escola até a rodoviária juntos. E você fazia questão de esperar meu ônibus chegar para ir embora.":
    {
      title: MEMORY_TITLE,
      message:
        "E eu sempre fazia questão de caminhar com você porque assim conseguia passar mais tempo ao seu lado. Nossas conversas sempre me deixavam muito feliz, porque perto de você eu conseguia ser eu mesmo.",
    },

  "Quando tiraram uma foto da minha cabeça e eu estava com uma falha capilar na nuca. E você criou o apelido Cálvaro, e virou moda.":
    {
      title: MEMORY_TITLE,
      message:
        "Apesar desse apelido ter me irritado na época, eu simplesmente aceitava feliz, porque isso fazia você e nossos amigos da sala sorrirem muito com a situação. KKKKKKK",
    },

  "Quando nós assistimos o filme de Five Nights at Freddy's logo após cancelar a viagem para Cumuruxatiba devido a tempestade, e logo em seguida fomos dormir.":
    {
      title: MEMORY_TITLE,
      message:
        "Naquele dia eu fiquei um pouco triste por não podermos ir à praia juntos. Mas, olhando hoje, passar aquele tempo assistindo filme com você acabou sendo muito melhor do que qualquer viagem poderia ter sido.",
    },

  "Quando fomos para a praia pela primeira vez juntos, e você ficava me guiando pela praia por que eu não enxergava sem meus óculos.":
    {
      title: MEMORY_TITLE,
      message:
        "Na verdade, eu conseguia 'enxergar' tudo. Mas ver você me ajudando a me guiar era muito fofo. Eu adorava. ^^",
    },

  "Quando fomos no clube de piscina num dia caloroso e logo em seguida após chegarmos na casa de Dona Selma, fomos assistir A Casa do Dragão.":
    {
      title: MEMORY_TITLE,
      message:
        "Foi muito fofo ver a senhorinha elogiando o seu maiô e você ficando completamente vermelha e sem graça. Acho que deveríamos voltar naquele clube mais vezes.",
    },

  "Quando íamos para a UPT juntos e ficávamos o caminho inteiro rindo. E na volta que era tarde, você sempre me abraçava forte por que eu tremia muito de frio (Foi em um desses dias que raptei o seu casaco amarelo).":
    {
      title: MEMORY_TITLE,
      message:
        "Às vezes eu fingia que estava com mais frio só para ganhar um abraço seu... Hehehe. Eu realmente gosto de toque físico. E sim... eu roubei seu casaco por praticamente seis meses porque ele era muito confortável. Além disso, ele tinha o seu cheirinho, e foi um verdadeiro sofrimento ter que devolver.",
    },

  Gratidão: {
    title: FEELING_TITLE,
    message:
      "Se essa foi a palavra que você escolheu, então já valeu a pena tudo o que vivemos até aqui. Saber que, de alguma forma, consegui deixar lembranças boas na sua vida é algo que eu vou guardar para sempre. Eu também sou muito grato por cada conversa, cada risada e por cada momento que tivemos juntos. Você tornou muitos dias comuns muito mais especiais.",
  },

  Admiração: {
    title: FEELING_TITLE,
    message:
      "Confesso que ler isso me deixa até um pouco sem jeito. Sempre fui eu quem admirou você: sua inteligência, seu coração enorme, a forma como você trata as pessoas e consegue iluminar qualquer ambiente. Se existe alguém aqui digno de admiração, na minha visão, sempre foi você.",
  },

  Carinho: {
    title: FEELING_TITLE,
    message:
      "Acho que carinho sempre foi a forma mais natural que encontrei de demonstrar o quanto você é importante para mim. Em cada abraço, em cada conversa, em cada brincadeira ou preocupação, existia um pedacinho desse sentimento. Saber que você também sente isso por mim faz meu coração ficar em paz.",
  },

  Paixão: {
    title: FEELING_TITLE,
    message:
      "Se essa foi realmente a palavra que você escolheu... então preciso confessar uma coisa: durante muito tempo eu também senti algo que era difícil colocar em palavras. Talvez tenha sido justamente isso que me motivou a criar toda esta experiência para você. Independentemente do nome que esse sentimento tenha hoje, quero que você saiba que você sempre ocupou um lugar muito especial no meu coração.",
  },
};

export function getMemoryResponse(optionLabel: string): MemoryResponse | undefined {
  return memoryResponses[optionLabel.trim()];
}
