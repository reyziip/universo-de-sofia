const STORAGE_KEY = "respostascts";

type ChapterCacheStore = Record<number, unknown>;

/**
 * Cache local do payload de cada capítulo (perguntas, alternativas, qual é
 * a certa e qual peça ela libera) para responder na hora ao clicar em
 * avançar, sem depender de uma ida ao servidor. Só passa a existir a partir
 * do Capítulo 1 — não é tocado nas telas de abertura/preparação, já que só
 * se chega lá clicando em "Começar". Fica tudo sob uma única chave
 * ("respostascts") para ser fácil de achar em Aplicativo > Local Storage
 * no F12.
 */
function readStore(): ChapterCacheStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ChapterCacheStore) : {};
  } catch {
    return {};
  }
}

function writeStore(store: ChapterCacheStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // localStorage indisponível (modo privado, quota cheia) — cache é só otimização.
  }
}

export function readChapterCache<T>(chapterNumber: number): T | null {
  const store = readStore();
  return (store[chapterNumber] as T) ?? null;
}

export function writeChapterCache<T>(chapterNumber: number, data: T): void {
  const store = readStore();
  store[chapterNumber] = data;
  writeStore(store);
}

export function clearAllChapterCaches(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignora
  }
}
