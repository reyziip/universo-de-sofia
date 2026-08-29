"use client";

import { usePathname } from "next/navigation";
import { StarBackground } from "@/components/effects/StarBackground";

const STARFIELD_ROUTES = new Set(["/", "/preparacao"]);

/**
 * StarBackground mora no layout raiz (não em cada página) para não
 * desmontar/remontar ao navegar de "/" para "/preparacao" — antes, as
 * duas telas montavam seu próprio fundo (~40 estrelas + nebulosa +
 * partículas cada) e, como a troca de página faz crossfade com as duas
 * montadas ao mesmo tempo, ficavam dois fundos inteiros animando junto
 * bem na hora da navegação — pesado a ponto de travar no celular. Aqui é
 * uma instância só, que nunca reinicia nessa troca específica.
 */
export function ConditionalStarBackground() {
  const pathname = usePathname();
  if (!STARFIELD_ROUTES.has(pathname ?? "")) return null;
  return <StarBackground />;
}
