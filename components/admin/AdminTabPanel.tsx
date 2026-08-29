"use client";

import type { ReactNode } from "react";
import { useAdminTabs, type AdminTabKey } from "./AdminTabsContext";

type AdminTabPanelProps = {
  tab: AdminTabKey;
  children: ReactNode;
};

/**
 * Os dois painéis (Conteúdo e Perguntas) já vêm prontos do servidor —
 * trocar de aba só alterna a visibilidade via CSS, sem desmontar nem
 * refazer a busca.
 */
export function AdminTabPanel({ tab, children }: AdminTabPanelProps) {
  const { activeTab } = useAdminTabs();
  return <div className={activeTab === tab ? "" : "hidden"}>{children}</div>;
}
