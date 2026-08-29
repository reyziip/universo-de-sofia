"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { TransitionStars } from "./TransitionStars";

/**
 * Troca de página como virar uma nova página da história: a anterior
 * esmaece, um brilho de estrelas atravessa a tela, e a próxima aparece
 * em seguida. Substitui a troca instantânea padrão do Next.js.
 *
 * `mode="wait"` de propósito: sem isso (como era antes), a página que está
 * saindo e a que está entrando ficam as DUAS montadas ao mesmo tempo por
 * ~200ms — se qualquer uma delas tiver um Starfield, PuzzleShowcase, etc.,
 * roda tudo em dobro bem na hora da navegação, o que é pesado e comum no
 * fluxo de capítulo→presente→capítulo. As durações abaixo são propositalmente
 * curtas (saída rápida, entrada um pouco mais suave) pra troca inteira ainda
 * ficar em ~270ms — mais direta do que a versão anterior, não mais lenta.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();

  const [prevPathname, setPrevPathname] = useState(pathname);
  const [showBurst, setShowBurst] = useState(false);

  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    if (!reduceMotion) setShowBurst(true);
  }

  useEffect(() => {
    if (!showBurst) return;
    const timeout = setTimeout(() => setShowBurst(false), 400);
    return () => clearTimeout(timeout);
  }, [showBurst]);

  return (
    <>
      {showBurst && <TransitionStars />}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={pathname}
          initial={reduceMotion ? false : { opacity: 0, scale: 0.99 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0, scale: 1.005 }}
          transition={{ duration: reduceMotion ? 0 : 0.15, ease: "easeInOut" }}
          className="flex flex-1 flex-col pt-8"
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </>
  );
}
