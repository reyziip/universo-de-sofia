"use client";

import { motion } from "framer-motion";
import { useAdminTabs, type AdminTabKey } from "./AdminTabsContext";

const TABS: { key: AdminTabKey; label: string }[] = [
  { key: "content", label: "Conteúdo" },
  { key: "questions", label: "Perguntas" },
  { key: "settings", label: "Configurações" },
];

export function AdminNav() {
  const { activeTab, setActiveTab } = useAdminTabs();

  return (
    <nav className="flex gap-1 rounded-full border border-silver/10 bg-night/40 p-1 font-sans text-sm">
      {TABS.map((tab) => {
        const active = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`relative rounded-full px-4 py-1.5 transition duration-150 active:scale-95 ${
              active ? "text-night" : "text-silver hover:text-ivory"
            }`}
          >
            {active && (
              <motion.span
                layoutId="admin-nav-active"
                className="absolute inset-0 rounded-full bg-lilac"
                transition={{ type: "spring", stiffness: 500, damping: 34 }}
              />
            )}
            <span className="relative z-10">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
