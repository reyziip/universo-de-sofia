"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ImageLightbox } from "@/components/nasa/ImageLightbox";
import { fetchWithTimeout } from "@/lib/utils/fetchWithTimeout";
import { notifyJourneyProgress } from "@/lib/progress/journey";
import { consumePrefetch } from "@/lib/progress/prefetchCache";

type NasaItem = {
  id: string;
  order_index: number;
  image_url: string;
  object_name: string;
  year: number | null;
  description: string;
  credit: string;
  source_url: string;
};

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; items: NasaItem[]; selectedItemId: string | null };

export default function NasaPage() {
  // O Capítulo 4 já buscou esta galeria em segundo plano assim que as
  // perguntas terminaram — se chegou a tempo, mostra ela na hora em vez de
  // "Carregando...", enquanto o efeito abaixo revalida silenciosamente com
  // o servidor.
  const [state, setState] = useState<LoadState>(() => {
    const prefetched = consumePrefetch<{ items: NasaItem[]; selectedItemId: string | null }>("nasa");
    return prefetched
      ? { status: "ready", items: prefetched.items, selectedItemId: prefetched.selectedItemId }
      : { status: "loading" };
  });
  const [saving, setSaving] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetchWithTimeout("/api/nasa");
        if (cancelled) return;

        if (res.status === 401) {
          setState({
            status: "error",
            message: "Sua sessão não foi encontrada. Atualize a página ou volte ao início.",
          });
          return;
        }

        if (!res.ok) {
          const body = await res.json().catch(() => null);
          setState({
            status: "error",
            message: body?.error ?? "Não foi possível carregar esta seção.",
          });
          return;
        }

        const body = await res.json();
        setState({ status: "ready", items: body.items, selectedItemId: body.selectedItemId });
      } catch {
        if (!cancelled) {
          setState({
            status: "error",
            message: "Sua conexão parece instável. Tente novamente.",
          });
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [retryToken]);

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
          <Link href="/" className="font-sans text-lilac underline transition duration-150 active:opacity-60">
            Voltar ao início
          </Link>
        </div>
      </main>
    );
  }

  const { items, selectedItemId } = state;

  async function handleSelect(itemId: string) {
    if (saving) return;
    setSaving(true);

    try {
      const res = await fetchWithTimeout("/api/nasa/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId }),
      });
      if (res.ok) {
        setState({ status: "ready", items, selectedItemId: itemId });
        notifyJourneyProgress();
      }
    } catch {
      // conexão instável: a seleção simplesmente não é salva desta vez.
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="flex flex-1 flex-col items-center gap-10 px-6 py-12">
      <header className="text-center max-w-md">
        <p className="font-sans text-sm tracking-[0.3em] uppercase text-periwinkle mb-3">
          O céu no dia em que Sofia nasceu
        </p>
        <p className="font-sans text-silver whitespace-pre-line">
          Em 1º de setembro de 2006, Sofia Vitória Apolônio Cavalcanti chegou ao mundo.
          {"\n\n"}
          Enquanto sua história começava aqui na Terra, o universo continuava escrevendo
          histórias muito além dos nossos olhos.
          {"\n\n"}
          Estas são algumas das observações que o Hubble associou ao dia 1º de setembro em
          diferentes anos.
        </p>
        <p className="font-sans text-sm text-lilac/90 mt-6 rounded-xl border border-lilac/30 bg-lilac/5 px-4 py-3">
          Escolha a imagem que mais combinar com você — ela vai virar o cenário da próxima
          página da sua jornada.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full max-w-5xl">
        {items.map((item, index) => {
          const isSelected = item.id === selectedItemId;
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: index * 0.05 }}
              className={`group flex flex-col rounded-2xl border p-4 transition-colors ${
                isSelected
                  ? "border-lilac bg-lilac/10"
                  : "border-silver/20 bg-deep-purple/40 hover:border-periwinkle/60"
              }`}
            >
              <button
                type="button"
                onClick={() => setLightboxIndex(index)}
                aria-label={`Ampliar imagem: ${item.object_name}`}
                className="relative block w-full aspect-square overflow-hidden rounded-xl mb-4 bg-night transition duration-150 active:scale-[0.98]"
              >
                <Image
                  src={item.image_url}
                  alt={item.object_name}
                  fill
                  sizes="(min-width: 1024px) 320px, (min-width: 640px) 45vw, 90vw"
                  quality={70}
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-night/0 group-hover:bg-night/40 transition-colors">
                  <span className="font-sans text-xs tracking-[0.2em] uppercase text-ivory opacity-0 group-hover:opacity-100 transition-opacity">
                    Ampliar
                  </span>
                </span>
              </button>

              <div className="flex items-start justify-between gap-2 mb-2">
                <h2 className="font-display text-lg text-ivory leading-snug">
                  {item.object_name}
                </h2>
                {item.year && (
                  <span className="shrink-0 rounded-full border border-periwinkle/40 px-2 py-0.5 text-[11px] font-sans text-periwinkle">
                    {item.year}
                  </span>
                )}
              </div>

              <p className="font-sans text-sm text-silver/90 leading-relaxed mb-3 flex-1">
                {item.description}
              </p>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-silver/10">
                <p className="font-sans text-xs italic text-silver/50">{item.credit}</p>
                <button
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  disabled={saving}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-sans tracking-wide transition duration-150 active:scale-95 disabled:opacity-40 disabled:active:scale-100 ${
                    isSelected
                      ? "border-lilac bg-lilac text-night"
                      : "border-silver/30 text-ivory hover:border-lilac hover:text-lilac"
                  }`}
                >
                  {isSelected ? "Escolhida" : "Escolher"}
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>

      <AnimatePresence>
        {lightboxIndex !== null && (
          <ImageLightbox
            item={items[lightboxIndex]}
            isSelected={items[lightboxIndex].id === selectedItemId}
            saving={saving}
            onClose={() => setLightboxIndex(null)}
            onPrev={() =>
              setLightboxIndex((current) =>
                current === null ? current : (current - 1 + items.length) % items.length
              )
            }
            onNext={() =>
              setLightboxIndex((current) =>
                current === null ? current : (current + 1) % items.length
              )
            }
            onSelect={() => handleSelect(items[lightboxIndex].id)}
          />
        )}
      </AnimatePresence>

      {selectedItemId && (
        <div className="flex flex-col items-center gap-6 text-center max-w-md">
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="font-sans text-lilac whitespace-pre-line"
          >
            Entre incontáveis estrelas, você escolheu esta.
            {"\n\n"}
            Entre bilhões de pessoas no mundo, eu tive a sorte de encontrar você.
          </motion.p>
          <Link
            href="/capitulo/5"
            className="rounded-full bg-lilac px-8 py-3 text-night font-sans transition duration-150 hover:bg-periwinkle active:scale-95"
          >
            Continuar
          </Link>
        </div>
      )}
    </main>
  );
}
