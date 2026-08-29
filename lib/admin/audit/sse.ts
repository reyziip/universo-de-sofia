import type { NextRequest } from "next/server";

const DEFAULT_INTERVAL_MS = 2500;
const PING_AFTER_MS = 15000;

/**
 * Server-Sent Events genérico para o painel ADMIN → Sessões ficar "ao
 * vivo" sem expor nenhuma chave do Supabase ao navegador: o servidor
 * reconsulta o banco a cada `intervalMs` (com a service role, atrás do
 * mesmo gate de senha da área) e só manda um novo evento quando o
 * resultado de fato mudou — nunca recarrega a UI à toa. Ver decisão no
 * plano: Supabase Realtime no navegador exigiria expor a anon key
 * publicamente (vazaria dados de auditoria contornando a senha própria
 * desta área) e a versão instalada do realtime-js exige Node >=22.
 */
export function createPollingSSEResponse<T>(
  request: NextRequest,
  poll: () => Promise<T>,
  opts?: { intervalMs?: number }
): Response {
  const intervalMs = opts?.intervalMs ?? DEFAULT_INTERVAL_MS;
  const encoder = new TextEncoder();

  let closed = false;
  let timer: ReturnType<typeof setInterval> | null = null;
  let lastPayload: string | null = null;
  let lastSentAt = 0;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const tick = async () => {
        if (closed) return;
        try {
          const value = await poll();
          const payload = JSON.stringify(value);
          const now = Date.now();

          if (payload !== lastPayload) {
            lastPayload = payload;
            lastSentAt = now;
            controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
          } else if (now - lastSentAt > PING_AFTER_MS) {
            lastSentAt = now;
            controller.enqueue(encoder.encode(`: ping\n\n`));
          }
        } catch {
          // Best-effort: uma falha pontual de consulta não derruba a
          // conexão — só tenta de novo no próximo tick.
        }
      };

      await tick();
      timer = setInterval(tick, intervalMs);

      request.signal.addEventListener("abort", () => {
        closed = true;
        if (timer) clearInterval(timer);
        try {
          controller.close();
        } catch {
          // já pode ter sido fechado pelo próprio browser desconectando.
        }
      });
    },
    cancel() {
      closed = true;
      if (timer) clearInterval(timer);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
