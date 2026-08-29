import { fetchWithTimeout } from "./fetchWithTimeout";

let inFlight: Promise<Response> | null = null;

/**
 * `/api/session` é buscado por vários componentes independentes que não
 * sabem uns dos outros — a barra de progresso da jornada e o primer de
 * cache moram os dois no layout raiz, e páginas como /foto-final e
 * /encerramento buscam de novo por conta própria. Sem isso, uma mesma
 * visita chegava a disparar 2-3 requisições idênticas em paralelo.
 * Chamadas feitas enquanto uma já está em andamento reaproveitam a mesma
 * resposta (cada uma lendo sua própria cópia via `clone()`); assim que
 * ela chega — sucesso ou erro — o cache libera, então a próxima chamada
 * sempre busca dados frescos de novo, nunca fica presa em algo velho.
 */
export function fetchSessionSnapshot(): Promise<Response> {
  if (!inFlight) {
    inFlight = fetchWithTimeout("/api/session").finally(() => {
      inFlight = null;
    });
  }
  return inFlight.then((res) => res.clone());
}
