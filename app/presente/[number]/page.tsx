"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { CodeInput } from "@/components/gifts/CodeInput";
import { AchievementUnlock } from "@/components/gifts/AchievementUnlock";
import { KirariDollExperience } from "@/components/gifts/KirariDollExperience";
import { PhotoConstellation } from "@/components/puzzle/PhotoConstellation";
import { pillars } from "@/lib/content/copy";
import { fetchWithTimeout } from "@/lib/utils/fetchWithTimeout";
import { notifyJourneyProgress } from "@/lib/progress/journey";
import { consumePrefetch } from "@/lib/progress/prefetchCache";

type GiftData = {
  giftNumber: number;
  responsiblePerson: string | null;
  locationType: "person" | "verbal_clue" | "inside_house";
  clue: string;
  unlocked: boolean;
  messageAfterUnlock: string | null;
  mainPhotoUrl?: string;
};

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string; canRetry: boolean }
  | { status: "ready"; data: GiftData };

const NEXT_HREF: Record<number, string | null> = {
  1: "/capitulo/2",
  2: "/pilares",
  3: "/capitulo/4",
  4: "/presente/5",
  5: "/carta",
};

// Presentes com uma tela de revelação própria (em vez do card padrão de
// "conquista desbloqueada"): escondem o título/pista genéricos assim que
// desbloqueados, porque a tela deles já é a revelação inteira.
const HAS_IMMERSIVE_REVEAL = new Set([4, 5]);

const HEADING: Record<GiftData["locationType"], string> = {
  person: "Uma pessoa guarda este presente",
  verbal_clue: "Alguém sabe onde procurar",
  inside_house: "Em algum lugar da sua própria história",
};

export default function GiftPage({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  const { number } = use(params);
  const giftNumber = Number(number);

  // O capítulo anterior já buscou este presente em segundo plano assim que
  // as perguntas terminaram — se o resultado chegou a tempo, mostra ele na
  // hora em vez de "Carregando...", enquanto o efeito abaixo revalida
  // silenciosamente com o servidor (mesmo padrão do cache do capítulo).
  const [state, setState] = useState<LoadState>(() => {
    const prefetched = consumePrefetch<GiftData>(`gift:${giftNumber}`);
    return prefetched ? { status: "ready", data: prefetched } : { status: "loading" };
  });
  const [retryToken, setRetryToken] = useState(0);

  const [loadedGiftNumber, setLoadedGiftNumber] = useState(giftNumber);
  if (giftNumber !== loadedGiftNumber) {
    setLoadedGiftNumber(giftNumber);
    const prefetched = consumePrefetch<GiftData>(`gift:${giftNumber}`);
    setState(prefetched ? { status: "ready", data: prefetched } : { status: "loading" });
  }

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetchWithTimeout(`/api/gift/${giftNumber}`);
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
            message: body?.error ?? "Não foi possível carregar este presente.",
            canRetry: false,
          });
          return;
        }

        setState({ status: "ready", data: await res.json() });
      } catch {
        if (!cancelled) {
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
  }, [giftNumber, retryToken]);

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

  const gift = state.data;
  const nextHref = NEXT_HREF[gift.giftNumber] ?? null;
  const isFinalGift = gift.giftNumber === 4;

  async function handleUnlock(code: string) {
    let res: Response;
    try {
      res = await fetchWithTimeout(`/api/gift/${giftNumber}/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
    } catch {
      return { correct: false, warning: "Sua conexão parece instável. Tente novamente." };
    }

    const body = await res.json().catch(() => null);

    if (res.ok && body?.correct) {
      setState({
        status: "ready",
        data: { ...gift, unlocked: true, messageAfterUnlock: body.messageAfterUnlock },
      });
      notifyJourneyProgress();
      return { correct: true };
    }

    return { correct: false, warning: body?.warning };
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-16 text-center">
      <p className="font-sans text-sm tracking-[0.3em] uppercase text-periwinkle">
        Presente {gift.giftNumber}
      </p>

      {!(HAS_IMMERSIVE_REVEAL.has(gift.giftNumber) && gift.unlocked) && (
        <>
          <h1 className="font-display text-3xl md:text-4xl text-ivory max-w-md">
            {HEADING[gift.locationType]}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="font-sans text-silver whitespace-pre-line max-w-md"
          >
            {gift.clue}
          </motion.p>
        </>
      )}

      {gift.unlocked ? (
        <div className="flex flex-col items-center gap-6">
          {gift.giftNumber === 1 && (
            <AchievementUnlock icon="/images/miniimpressora.png" name="Mini Impressora" />
          )}

          {gift.giftNumber === 2 && (
            <AchievementUnlock icon="/images/camera.png" name="Câmera Digital Retro" />
          )}

          {gift.giftNumber === 3 && (
            <AchievementUnlock
              icon="/images/presente3.png"
              name="Ursinho Hello Kitty e Chaveirinho"
            />
          )}

          {isFinalGift && gift.mainPhotoUrl && (
            <PhotoConstellation mainImageSrc={gift.mainPhotoUrl} />
          )}

          {gift.giftNumber === 5 && <KirariDollExperience />}

          <p className="font-sans text-lilac whitespace-pre-line max-w-md">
            {gift.messageAfterUnlock}
          </p>

          {isFinalGift && (
            <p className="font-sans text-silver whitespace-pre-line max-w-md">
              {pillars.jointText}
            </p>
          )}

          {nextHref && (
            <Link
              href={nextHref}
              className="rounded-full bg-lilac px-8 py-3 text-night font-sans transition duration-150 hover:bg-periwinkle active:scale-95"
            >
              Continuar
            </Link>
          )}
        </div>
      ) : (
        <CodeInput onSubmit={handleUnlock} />
      )}
    </main>
  );
}
