"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export type AdminTabKey = "content" | "questions" | "settings";

type AdminTabsContextValue = {
  activeTab: AdminTabKey;
  setActiveTab: (tab: AdminTabKey) => void;
};

const AdminTabsContext = createContext<AdminTabsContextValue | null>(null);

/**
 * Estado da aba ativa (Conteúdo/Perguntas) do painel admin. Os dados dos
 * dois painéis já chegam prontos do servidor numa única busca — trocar de
 * aba é só alternar essa flag, sem navegação nem nova ida ao banco.
 */
export function AdminTabsProvider({ children }: { children: ReactNode }) {
  const [activeTab, setActiveTab] = useState<AdminTabKey>("content");
  const value = useMemo(() => ({ activeTab, setActiveTab }), [activeTab]);
  return <AdminTabsContext.Provider value={value}>{children}</AdminTabsContext.Provider>;
}

export function useAdminTabs(): AdminTabsContextValue {
  const context = useContext(AdminTabsContext);
  if (!context) {
    throw new Error("useAdminTabs precisa estar dentro de um AdminTabsProvider.");
  }
  return context;
}
