"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { writeChapterCache } from "@/lib/progress/chapterCache";
import { fetchSessionSnapshot } from "@/lib/utils/fetchSessionSnapshot";

/**
 * Assim que o site é aberto — carregamento inicial, não a cada navegação
 * interna, já que este componente vive no layout raiz e só monta uma vez
 * por visita — busca no servidor os capítulos já desbloqueados e
 * atualiza o cache local (respostascts). Garante que uma edição feita no
 * painel admin (pergunta ou resposta certa) chegue ao navegador assim que
 * o site for reaberto, mesmo que aquele capítulo já estivesse em cache de
 * uma visita anterior.
 */
export function AnswerCachePrimer() {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin") ?? false;

  useEffect(() => {
    if (isAdminRoute) return;

    let cancelled = false;

    async function prime() {
      const sessionRes = await fetchSessionSnapshot().catch(() => null);
      if (cancelled || !sessionRes?.ok) return;

      const session = await sessionRes.json().catch(() => null);
      const currentChapter = session?.currentChapter;
      if (!Number.isInteger(currentChapter) || currentChapter < 1) return;

      await Promise.all(
        Array.from({ length: currentChapter }, (_, i) => i + 1).map(async (chapterNumber) => {
          const res = await fetch(`/api/chapter/${chapterNumber}`).catch(() => null);
          if (cancelled || !res?.ok) return;
          const data = await res.json().catch(() => null);
          if (data) writeChapterCache(chapterNumber, data);
        })
      );
    }

    prime();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só na abertura do site, não a cada troca de rota
  }, []);

  return null;
}
