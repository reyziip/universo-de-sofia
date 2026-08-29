/**
 * Itens da galeria "O céu no dia em que Sofia nasceu" (seção 12).
 *
 * Conteúdo real, obtido na ferramenta oficial do Hubble para o dia 1º de
 * setembro (https://science.nasa.gov/mission/hubble/multimedia/what-did-hubble-see-on-your-birthday/).
 * As imagens precisam existir em public/images/nasa/nasa-1.jpg ... nasa-5.jpg
 * (rode scripts/seed-nasa.ts de novo depois de trocar qualquer arquivo aqui).
 */

export type NasaItemContent = {
  orderIndex: number;
  imageUrl: string;
  objectName: string;
  year: number | null;
  description: string;
  credit: string;
  sourceUrl: string;
};

const HUBBLE_BIRTHDAY_TOOL_URL =
  "https://science.nasa.gov/mission/hubble/multimedia/what-did-hubble-see-on-your-birthday/";

export const nasaItemsContent: NasaItemContent[] = [
  {
    orderIndex: 1,
    imageUrl: "/images/nasa/nasa-1.jpg",
    objectName: "Campo Ultra Profundo do Hubble",
    year: null,
    description:
      "Esta imagem do Campo Ultra Profundo do Hubble inclui observações em infravermelho que permitiram ao telescópio enxergar mais fundo no universo do que nunca. Os objetos mais fracos e avermelhados da imagem são galáxias formadas 600 milhões de anos após o Big Bang.",
    credit: "NASA, ESA, Hubble",
    sourceUrl: HUBBLE_BIRTHDAY_TOOL_URL,
  },
  {
    orderIndex: 2,
    imageUrl: "/images/nasa/nasa-2.jpg",
    objectName: "Pilares da Criação em Luz Infravermelha",
    year: null,
    description:
      "Observando em luz próxima do infravermelho, é possível ver através de grande parte do gás e da poeira dos Pilares da Criação, na Nebulosa da Águia, revelando estrelas por trás da nebulosa e escondidas dentro dos próprios pilares.",
    credit: "NASA, ESA, Hubble",
    sourceUrl: HUBBLE_BIRTHDAY_TOOL_URL,
  },
  {
    orderIndex: 3,
    imageUrl: "/images/nasa/nasa-3.jpg",
    objectName: "Sistema Binário de Asteroides 288P",
    year: null,
    description:
      "Dois asteroides orbitando um ao outro como um par, conhecidos coletivamente como 2006 VW139/288P, apresentam características de cometa: um halo brilhante de material chamado coma e uma longa cauda de poeira.",
    credit: "NASA, ESA, Hubble",
    sourceUrl: HUBBLE_BIRTHDAY_TOOL_URL,
  },
  {
    orderIndex: 4,
    imageUrl: "/images/nasa/nasa-4.jpg",
    objectName: "Aglomerado de Galáxias MACS J0416.1-2403",
    year: null,
    description:
      "O massivo aglomerado de galáxias MACS J0416.1-2403 tem uma massa equivalente a um milhão de bilhões de sóis. O campo gravitacional do aglomerado amplia e distorce a luz de galáxias muito distantes atrás dele — um fenômeno chamado lente gravitacional.",
    credit: "NASA, ESA e L. Infante (Pontificia Universidad Católica de Chile)",
    sourceUrl: HUBBLE_BIRTHDAY_TOOL_URL,
  },
  {
    orderIndex: 5,
    imageUrl: "/images/nasa/nasa-5.jpg",
    objectName: "Campo Paralelo de Abell 370",
    year: null,
    description:
      "Esta é a vista de uma porção aleatória do céu que revela como o universo se parece em grande escala: um 'papel de parede' de incontáveis galáxias espalhadas pelo espaço e pelo tempo, com formas, idades e populações estelares muito variadas.",
    credit: "NASA, ESA, Hubble",
    sourceUrl: HUBBLE_BIRTHDAY_TOOL_URL,
  },
];
