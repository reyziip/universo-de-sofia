"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

/**
 * "Área restrita" — segunda senha, exclusiva da área Sessões (seção 3/4
 * do pedido). Some após sucesso porque a página que renderiza isto é um
 * Server Component (app/admin/(protected)/sessoes/page.tsx) que checa o
 * cookie a cada carregamento — `window.location.reload()` faz o servidor
 * revalidar e já renderizar o painel de verdade, sem precisar duplicar
 * lógica de "troca de tela" aqui.
 */
export function AuditGate() {
  const reduceMotion = useReducedMotion();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (loading || !password) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/audit/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (res.status === 429) {
        setError("Muitas tentativas. Aguarde alguns minutos antes de tentar de novo.");
        setLoading(false);
        return;
      }

      if (!res.ok) {
        setError("Senha incorreta.");
        setPassword("");
        setLoading(false);
        return;
      }

      window.location.reload();
    } catch {
      setError("Não foi possível verificar a senha. Tente novamente.");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.4 }}
        className="w-full max-w-sm rounded-2xl border border-silver/15 bg-deep-purple/50 p-6 text-center shadow-[0_0_40px_-12px_rgba(201,162,255,0.25)]"
      >
        <div
          className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-lilac/30 bg-lilac/10 text-xl"
          aria-hidden
        >
          🔒
        </div>
        <h1 className="font-display text-xl text-ivory">Área restrita</h1>
        <p className="mt-2 font-sans text-sm text-silver/70">
          Digite a senha para visualizar as sessões da experiência.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3">
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Senha"
            autoFocus
            disabled={loading}
            className="w-full rounded-lg border border-silver/20 bg-night px-4 py-2.5 text-center text-ivory text-sm focus:border-lilac focus:outline-none"
          />

          {error && <p className="font-sans text-xs text-rose">{error}</p>}

          <button
            type="submit"
            disabled={loading || !password}
            className="mt-1 self-center rounded-full bg-lilac px-6 py-2 font-sans text-sm text-night transition duration-150 hover:bg-periwinkle active:scale-95 disabled:opacity-50 disabled:active:scale-100"
          >
            {loading ? "Verificando..." : "Desbloquear"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
