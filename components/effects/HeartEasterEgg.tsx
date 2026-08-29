"use client";

import { useState } from "react";
import { DottedHeartButton } from "./DottedHeartButton";
import { HeartCelebration } from "./HeartCelebration";

const REQUIRED_CLICKS = 20;

/**
 * Segredo fixo em todas as páginas: um coração pontilhado que, depois de
 * 20 cliques (cada um com um brilho um pouco maior), dispara fogos de
 * artifício e um coração desenhado na tela. O contador zera ao fim da
 * celebração, para poder ser descoberto de novo.
 */
export function HeartEasterEgg() {
  const [clicks, setClicks] = useState(0);
  const [celebrating, setCelebrating] = useState(false);

  function handleClick() {
    if (celebrating) return;

    const next = clicks + 1;
    if (next >= REQUIRED_CLICKS) {
      setCelebrating(true);
      setClicks(0);
      return;
    }
    setClicks(next);
  }

  return (
    <>
      <DottedHeartButton clicks={clicks} required={REQUIRED_CLICKS} onClick={handleClick} />
      {celebrating && <HeartCelebration onFinished={() => setCelebrating(false)} />}
    </>
  );
}
