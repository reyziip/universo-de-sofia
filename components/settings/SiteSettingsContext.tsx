"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { DEFAULT_SETTINGS } from "@/lib/settings/defaults";
import type { SiteSettings } from "@/lib/settings/types";

type SiteSettingsState = {
  settings: SiteSettings;
  backgroundMusicUrl: string | null;
};

const SiteSettingsContext = createContext<SiteSettingsState>({
  settings: DEFAULT_SETTINGS,
  backgroundMusicUrl: null,
});

/**
 * Entrega as configurações globais (site_settings) para toda a árvore do
 * site. Começa sempre com os padrões (= comportamento atual do site) tanto
 * no servidor quanto na primeira renderização do cliente — igual ao
 * `useIsMobile()` já usado em todo o site — e só troca pelo valor real
 * depois de montado, via `/api/settings`. Ler o valor real direto no
 * servidor (dentro do layout raiz) pareceria mais direto, mas muitas
 * páginas deste site são pré-renderizadas como estáticas por performance
 * e ficam em cache por minutos — congelaria as configurações no que
 * existia no momento do build/último cache, não no que o admin salvou
 * depois. Buscando no cliente, cada carregamento de página pega o valor
 * atual de verdade, sem abrir mão do HTML estático rápido nem arriscar o
 * mesmo tipo de erro de hidratação já corrigido nesta experiência.
 */
export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SiteSettingsState>({
    settings: DEFAULT_SETTINGS,
    backgroundMusicUrl: null,
  });

  useEffect(() => {
    let cancelled = false;

    fetch("/api/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setState({ settings: data.settings, backgroundMusicUrl: data.backgroundMusicUrl });
      })
      .catch(() => {
        // Sem configurações reais disponíveis (rede instável, etc.) — os
        // padrões já em uso reproduzem o comportamento normal do site.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return <SiteSettingsContext.Provider value={state}>{children}</SiteSettingsContext.Provider>;
}

export function useSiteSettings(): SiteSettings {
  return useContext(SiteSettingsContext).settings;
}

export function useBackgroundMusicUrl(): string | null {
  return useContext(SiteSettingsContext).backgroundMusicUrl;
}
