"use client";

import { use, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { QuestionCard, QuestionOption } from "@/components/quiz/QuestionCard";
import { MemoryReveal } from "@/components/quiz/MemoryReveal";
import { PuzzleShowcase } from "@/components/puzzle/PuzzleShowcase";
import { fetchWithTimeout } from "@/lib/utils/fetchWithTimeout";
import { notifyJourneyProgress } from "@/lib/progress/journey";
import { getMemoryResponse, MemoryResponse } from "@/lib/content/memory-responses";
import { readChapterCache, writeChapterCache } from "@/lib/progress/chapterCache";
import { stashPrefetch } from "@/lib/progress/prefetchCache";
import { MANY_WRONG_ATTEMPTS_WARNING } from "@/lib/content/quiz-messages";

const GIFT_FOR_CHAPTER: Record<number, number> = { 1: 1, 2: 2, 3: 3 };
const CONTINUE_HREF_FOR_CHAPTER: Record<number, string> = { 4: "/nasa", 5: "/foto-final" };

// Mesma chave que a tela seguinte consome via consumePrefetch — mantém os
// dois lados (aqui e lá) olhando para o mesmo endpoint por capítulo.
const PREFETCH_TARGET_FOR_CHAPTER: Record<number, { key: string; url: string }> = {
  1: { key: "gift:1", url: "/api/gift/1" },
  2: { key: "gift:2", url: "/api/gift/2" },
  3: { key: "gift:3", url: "/api/gift/3" },
  4: { key: "nasa", url: "/api/nasa" },
  5: { key: "session", url: "/api/session" },
};

type ChapterQuestion = {
  id: string;
  order_index: number;
  prompt: string;
  options: QuestionOption[];
  correctOptionId: string | null;
  anyAnswerCorrect: boolean;
  pieceIndex: number | null;
};

type ChapterResponse = {
  chapter: { orderIndex: number; title: string; introText: string; outroText: string };
  questions: ChapterQuestion[];
  answeredQuestionIds: string[];
  progress: { currentChapter: number; correctAnswers: number; unlockedPieces: number[] };
  mainPhotoUrl: string;
  nasaBackgroundUrl: string | null;
};

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string; canRetry: boolean }
  | { status: "ready"; data: ChapterResponse };

export default function ChapterPage({
  params,
}: {
  params: Promise<{ n: string }>;
}) {
  const { n } = use(params);
  const chapterNumber = Number(n);

  // Começa sempre em "loading", igual no servidor e no cliente — mesmo que
  // exista cache local, ele só é aplicado no efeito abaixo (depois da
  // hidratação). Cheguei a ler o cache aqui na inicialização (evitava um
  // piscar de "Carregando..."), mas isso pode divergir do HTML que o
  // servidor mandou: o AnswerCachePrimer (layout raiz) preenche esse mesmo
  // cache em segundo plano assim que qualquer página carrega, então uma
  // navegação "dura" pro capítulo (recarregar, ou o "Ir para capítulo" do
  // menu da engrenagem, que usa window.location.href) pode chegar aqui com
  // o cache já preenchido no cliente mas não no servidor — o React descarta
  // e re-renderiza tudo do zero, o que pesa mais do que o piscar que eu
  // queria evitar. presente/[number]/nasa/foto-final não têm esse risco
  // porque só são alcançados por navegação client-side (Link), nunca por
  // link "duro" — capítulo é, por causa do menu da engrenagem.
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [answeredIds, setAnsweredIds] = useState<Set<string>>(new Set());
  const [unlockedPieces, setUnlockedPieces] = useState<number[]>([]);
  const [retryToken, setRetryToken] = useState(0);
  const [reveal, setReveal] = useState<MemoryResponse | null>(null);
  const [syncing, setSyncing] = useState(0);
  const [syncError, setSyncError] = useState(false);
  const [wrongAttempts, setWrongAttempts] = useState<Record<string, number>>({});
  const prefetchedNextScreenRef = useRef(false);
  // Fila de envio ao servidor: cada resposta só é enviada depois que a
  // anterior já terminou (ver persistAnswer abaixo) — a tela avança para a
  // próxima pergunta na hora de qualquer forma, só o POST em si é
  // serializado.
  const persistQueueRef = useRef<Promise<void>>(Promise.resolve());

  const [loadedChapterNumber, setLoadedChapterNumber] = useState(chapterNumber);
  if (chapterNumber !== loadedChapterNumber) {
    setLoadedChapterNumber(chapterNumber);
    const cached = readChapterCache<ChapterResponse>(chapterNumber);
    setState(cached ? { status: "ready", data: cached } : { status: "loading" });
    setAnsweredIds(new Set(cached?.answeredQuestionIds));
    setUnlockedPieces(cached?.progress.unlockedPieces ?? []);
  }

  // Zera o guard de prefetch sempre que o capítulo muda — feito num efeito
  // (não durante o render acima) porque refs não devem ser lidas/escritas
  // durante a renderização; efeitos são o lugar seguro para isso.
  useEffect(() => {
    prefetchedNextScreenRef.current = false;
  }, [chapterNumber]);

  useEffect(() => {
    let cancelled = false;

    // Enquanto a busca no servidor está a caminho, mostra a última versão
    // conhecida deste capítulo (perguntas, alternativas e respostas certas
    // não mudam de uma sessão para outra) para não ficar preso em
    // "Carregando..." — os dados de progresso são sempre revalidados abaixo.
    // (já aplicado de cara acima, na inicialização do estado — repetido aqui
    // só pra garantir o estado mais atual antes da busca de rede começar.)
    const cached = readChapterCache<ChapterResponse>(chapterNumber);
    if (cached) {
      setState({ status: "ready", data: cached });
      setAnsweredIds(new Set(cached.answeredQuestionIds));
      setUnlockedPieces(cached.progress.unlockedPieces);
    }

    async function load() {
      try {
        const res = await fetchWithTimeout(`/api/chapter/${chapterNumber}`);

        if (cancelled) return;

        if (res.status === 401) {
          setState({
            status: "error",
            message: "Sua sessão não foi encontrada. Atualize a página ou volte ao início.",
            canRetry: false,
          });
          return;
        }

        if (!res.ok) {
          const body = await res.json().catch(() => null);
          setState({
            status: "error",
            message: body?.error ?? "Não foi possível carregar este capítulo.",
            canRetry: false,
          });
          return;
        }

        const data: ChapterResponse = await res.json();
        setState({ status: "ready", data });
        setAnsweredIds(new Set(data.answeredQuestionIds));
        setUnlockedPieces(data.progress.unlockedPieces);
        writeChapterCache(chapterNumber, data);
      } catch {
        if (!cancelled && !cached) {
          setState({
            status: "error",
            message: "Sua conexão parece instável. Tente novamente.",
            canRetry: true,
          });
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [chapterNumber, retryToken]);

  // Assim que a última pergunta do capítulo é respondida E confirmada no
  // servidor (syncing === 0 — antes disso o current_chapter de lá ainda
  // pode não ter avançado), busca em segundo plano os dados da tela
  // seguinte, para a troca de tela ao clicar "Continuar" ser instantânea
  // em vez de mostrar "Carregando..." de novo.
  useEffect(() => {
    if (state.status !== "ready" || syncing > 0 || prefetchedNextScreenRef.current) return;

    const allAnswered = state.data.questions.every((q) => answeredIds.has(q.id));
    if (!allAnswered) return;

    const target = PREFETCH_TARGET_FOR_CHAPTER[chapterNumber];
    if (!target) return;

    prefetchedNextScreenRef.current = true;
    fetchWithTimeout(target.url)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) stashPrefetch(target.key, data);
      })
      .catch(() => {
        // Prefetch é só otimização — a tela seguinte busca os dados normalmente se isto falhar.
      });
  }, [state, answeredIds, syncing, chapterNumber]);

  if (state.status === "loading") {
    return (
      <main className="flex flex-1 items-center justify-center px-6 py-16 text-center">
        <p className="font-sans text-silver">Carregando...</p>
      </main>
    );
  }

  if (state.status === "error") {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
        <p className="font-sans text-silver">{state.message}</p>
        <div className="flex gap-4">
          {state.canRetry && (
            <button
              type="button"
              onClick={() => {
                setState({ status: "loading" });
                setRetryToken((t) => t + 1);
              }}
              className="font-sans text-lilac underline transition duration-150 active:opacity-60"
            >
              Tentar novamente
            </button>
          )}
          <Link href="/" className="font-sans text-lilac underline transition duration-150 active:opacity-60">
            Voltar ao início
          </Link>
        </div>
      </main>
    );
  }

  const { chapter, questions, nasaBackgroundUrl } = state.data;
  const pendingQuestions = questions.filter((q) => !answeredIds.has(q.id));
  const currentQuestion = pendingQuestions[0] ?? null;

  const giftForChapter = GIFT_FOR_CHAPTER[chapterNumber];
  const continueHref = giftForChapter
    ? `/presente/${giftForChapter}`
    : (CONTINUE_HREF_FOR_CHAPTER[chapterNumber] ?? null);

  // Persiste a resposta no servidor (progresso, peça desbloqueada, avanço de
  // capítulo) sem bloquear o feedback na tela, que já foi decidido
  // localmente logo abaixo. Tenta de novo uma vez antes de avisar que algo
  // não sincronizou.
  // `onSynced` só dispara depois que o POST realmente confirma — é o que
  // avisa a barra de progresso do topo (JourneyProgressBar) para buscar o
  // /api/session mais recente. Chamar isso antes do POST terminar criaria
  // uma corrida: a busca da barra do topo podia chegar ao servidor e ler a
  // sessão ANTES do próprio POST gravar a peça nova, fazendo o topo mostrar
  // um número desatualizado até a próxima resposta certa "mascarar" o
  // atraso — exatamente o oposto de "carregar a barra de perguntas e só
  // depois a de capítulos".
  //
  // As chamadas são enfileiradas (persistQueueRef), uma de cada vez: a tela
  // já avança para a pergunta seguinte na hora (estado local), mas se duas
  // respostas certas em sequência rápida fossem enviadas ao servidor ao
  // mesmo tempo, cada POST lia o unlocked_pieces de antes de qualquer uma
  // das duas terminar — e a última a gravar apagava silenciosamente a peça
  // que a outra tinha acabado de liberar. Enviando uma de cada vez, o
  // servidor sempre parte do estado mais atual.
  function persistAnswer(questionId: string, optionId: string, onSynced?: () => void) {
    setSyncing((n) => n + 1);

    function attempt(retriesLeft: number): Promise<void> {
      return fetchWithTimeout("/api/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId, optionId }),
      })
        .then((res) => {
          if (!res.ok) throw new Error("sync failed");
          setSyncError(false);
          onSynced?.();
        })
        .catch(() => {
          if (retriesLeft > 0) return attempt(retriesLeft - 1);
          setSyncError(true);
        });
    }

    persistQueueRef.current = persistQueueRef.current
      .then(() => attempt(1))
      .finally(() => setSyncing((n) => n - 1));
  }

  async function handleAnswer(optionId: string) {
    if (!currentQuestion) return { correct: false };

    const isCorrect =
      currentQuestion.anyAnswerCorrect || currentQuestion.correctOptionId === optionId;

    persistAnswer(currentQuestion.id, optionId, isCorrect ? notifyJourneyProgress : undefined);

    if (!isCorrect) {
      const attempts = (wrongAttempts[currentQuestion.id] ?? 0) + 1;
      setWrongAttempts((prev) => ({ ...prev, [currentQuestion.id]: attempts }));
      return {
        correct: false,
        warning: attempts >= 5 ? MANY_WRONG_ATTEMPTS_WARNING : undefined,
      };
    }

    if (currentQuestion.pieceIndex != null) {
      setUnlockedPieces((prev) =>
        Array.from(new Set([...prev, currentQuestion.pieceIndex as number])).sort((a, b) => a - b)
      );
    }
    setAnsweredIds((prev) => new Set(prev).add(currentQuestion.id));

    const chosenOption = currentQuestion.options.find((o) => o.id === optionId);
    const memoryResponse = chosenOption ? getMemoryResponse(chosenOption.label) : undefined;
    if (memoryResponse) {
      setReveal(memoryResponse);
    }

    return { correct: true };
  }

  return (
    <main className="relative flex flex-1 flex-col items-center gap-10 px-6 py-12 overflow-hidden">
      {nasaBackgroundUrl && (
        <>
          <div className="absolute inset-0 -z-20" aria-hidden="true">
            <Image
              src={nasaBackgroundUrl}
              alt=""
              fill
              sizes="100vw"
              quality={60}
              className="object-cover"
            />
          </div>
          <div className="absolute inset-0 -z-10 bg-night/80" aria-hidden="true" />
        </>
      )}

      <header className="text-center max-w-md">
        <p className="font-sans text-sm tracking-[0.3em] uppercase text-periwinkle mb-3">
          Capítulo {chapter.orderIndex}
        </p>
        <h1 className="font-display text-3xl md:text-4xl text-ivory mb-4">
          {chapter.title}
        </h1>
        <p className="font-sans text-silver whitespace-pre-line">{chapter.introText}</p>
      </header>

      <PuzzleShowcase imageSrc={state.data.mainPhotoUrl} unlockedPieces={unlockedPieces} />

      {/* Troca pergunta→revelação→pergunta seguinte→conclusão coordenada
          (uma esmaece enquanto a outra já entra) em vez da troca instantânea
          de antes — isso acontecia até 20x por jogada, então a diferença é
          bem perceptível, principalmente no celular. */}
      <AnimatePresence mode="popLayout" initial={false}>
        {reveal ? (
          <MemoryReveal
            key="reveal"
            title={reveal.title}
            message={reveal.message}
            onContinue={() => setReveal(null)}
          />
        ) : currentQuestion ? (
          <QuestionCard
            key={currentQuestion.id}
            prompt={currentQuestion.prompt}
            options={currentQuestion.options}
            onSubmit={handleAnswer}
          />
        ) : (
          <motion.div
            key="outro"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="flex flex-col items-center gap-6 text-center max-w-md"
          >
            {chapter.outroText && (
              <p className="font-sans text-silver whitespace-pre-line">{chapter.outroText}</p>
            )}
            {continueHref ? (
              syncing > 0 ? (
                <span className="rounded-full bg-lilac/40 px-8 py-3 text-night/70 font-sans cursor-wait">
                  Salvando...
                </span>
              ) : (
                <Link
                  href={continueHref}
                  className="rounded-full bg-lilac px-8 py-3 text-night font-sans transition duration-150 hover:bg-periwinkle active:scale-95"
                >
                  Continuar
                </Link>
              )
            ) : (
              <p className="font-sans text-silver/70 text-sm">
                O restante desta história continua em breve.
              </p>
            )}
            {syncError && (
              <p className="font-sans text-sm text-rose">
                Não foi possível salvar seu progresso. Verifique sua conexão antes de continuar.
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
