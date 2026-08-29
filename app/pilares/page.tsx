"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { fetchWithTimeout } from "@/lib/utils/fetchWithTimeout";

type PillarData = {
  title: string;
  text: string;
  message: string | null;
  photoUrl: string | null;
  videoUrl: string | null;
  audioUrl: string | null;
};

type PillarsResponse = {
  helena: PillarData | null;
  laura: PillarData | null;
  jointText: string | null;
};

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: PillarsResponse };

function PillarSection({ data }: { data: PillarData }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="w-full max-w-md rounded-2xl border border-silver/20 bg-deep-purple/40 p-6"
    >
      <h2 className="font-display text-2xl text-ivory mb-4">{data.title}</h2>
      <p className="font-sans text-silver whitespace-pre-line mb-4">{data.text}</p>

      {data.photoUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={data.photoUrl}
          alt=""
          className="w-full rounded-xl mb-4 object-cover"
        />
      )}
      {data.videoUrl && (
        <video controls className="w-full rounded-xl mb-4">
          <source src={data.videoUrl} />
        </video>
      )}
      {data.audioUrl && (
        <audio controls className="w-full mb-4">
          <source src={data.audioUrl} />
        </audio>
      )}
      {data.message && (
        <p className="font-sans text-lilac italic whitespace-pre-line">{data.message}</p>
      )}
    </motion.section>
  );
}

export default function PillarsPage() {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetchWithTimeout("/api/pillars");
        if (cancelled) return;

        if (res.status === 401) {
          setState({
            status: "error",
            message: "Sua sessão não foi encontrada. Atualize a página ou volte ao início.",
          });
          return;
        }

        if (!res.ok) {
          setState({ status: "error", message: "Não foi possível carregar esta seção." });
          return;
        }

        setState({ status: "ready", data: await res.json() });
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

  const { helena, laura, jointText } = state.data;

  return (
    <main className="flex flex-1 flex-col items-center gap-8 px-6 py-16">
      {helena && <PillarSection data={helena} />}
      {laura && <PillarSection data={laura} />}

      {jointText && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="font-sans text-silver whitespace-pre-line max-w-md text-center"
        >
          {jointText}
        </motion.p>
      )}

      <Link
        href="/capitulo/3"
        className="rounded-full bg-lilac px-8 py-3 text-night font-sans transition duration-150 hover:bg-periwinkle active:scale-95"
      >
        Continuar
      </Link>
    </main>
  );
}
