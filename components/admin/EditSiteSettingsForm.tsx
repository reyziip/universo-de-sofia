"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  updateSiteSettingsAction,
  resetSiteSettingsToDefaultsAction,
} from "@/app/admin/(protected)/settings-actions";
import { initialActionState } from "@/lib/admin/actionState";
import type { MobilePreset, SiteSettings } from "@/lib/settings/types";
import { Switch } from "@/components/ui/Switch";
import { Slider } from "@/components/ui/Slider";
import { Modal } from "@/components/admin/Modal";
import { submitClass, inputClass, labelClass } from "@/components/admin/formStyles";

export type SiteOverview = {
  totalSessions: number;
  sessionsInProgress: number;
  averageProgressPercent: number;
  giftsUnlocked: number;
  lastActivityAt: string | null;
  chaptersConfigured: number;
  mainPhotoConfigured: boolean;
  backgroundMusicConfigured: boolean;
};

function StatusDot({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2 font-sans text-sm text-silver">
      <span
        className={`h-2 w-2 shrink-0 rounded-full ${ok ? "bg-lilac" : "bg-silver/30"}`}
        aria-hidden
      />
      {label}
    </div>
  );
}

function formatDate(value: string | null): string {
  if (!value) return "Sem atividade ainda";
  return new Date(value).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

type EditSiteSettingsFormProps = {
  settings: SiteSettings;
  overview: SiteOverview;
};

export function EditSiteSettingsForm({ settings, overview }: EditSiteSettingsFormProps) {
  const [state, formAction, pending] = useActionState(updateSiteSettingsAction, initialActionState);
  const [resetState, resetAction, resetPending] = useActionState(
    resetSiteSettingsToDefaultsAction,
    initialActionState
  );
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const wasResetPending = useRef(resetPending);

  // Fecha o modal de confirmação sozinho quando a restauração termina sem
  // erro — mesma lógica de components/admin/useModalAction.ts (olha a
  // transição pending true→false, não só o valor de sucesso, porque um
  // "sucesso" repetido entre dois cliques não dispara o efeito de novo).
  useEffect(() => {
    if (wasResetPending.current && !resetPending && !resetState.error) {
      setConfirmResetOpen(false);
    }
    wasResetPending.current = resetPending;
  }, [resetPending, resetState.error]);

  // Estado local dos campos — o formulário só grava de verdade quando
  // "Salvar alterações" é clicado (regra 20: nada de uma requisição por
  // cada movimento de slider).
  const [experienceActive, setExperienceActive] = useState(settings.experienceActive);
  const [allowNewSessions, setAllowNewSessions] = useState(settings.allowNewSessions);
  const [maintenanceMode, setMaintenanceMode] = useState(settings.maintenanceMode);
  const [maintenanceMessage, setMaintenanceMessage] = useState(settings.maintenanceMessage);
  const [animationsEnabled, setAnimationsEnabled] = useState(settings.animationsEnabled);
  const [particlesEnabled, setParticlesEnabled] = useState(settings.particlesEnabled);
  const [backgroundMusicEnabled, setBackgroundMusicEnabled] = useState(
    settings.backgroundMusicEnabled
  );
  const [particleDensity, setParticleDensity] = useState(settings.particleDensity);
  const [glowIntensity, setGlowIntensity] = useState(settings.glowIntensity);
  const [parallaxIntensity, setParallaxIntensity] = useState(settings.parallaxIntensity);
  const [mobilePreset, setMobilePreset] = useState<MobilePreset>(settings.mobilePreset);
  const [closingButtonDelaySeconds, setClosingButtonDelaySeconds] = useState(
    settings.closingButtonDelaySeconds
  );

  // Um preset de mobile aplica um pacote coerente de sliders de uma vez —
  // só preenche os campos aqui (o admin ainda pode ajustar cada um depois
  // e só grava de fato ao salvar).
  function applyMobilePreset(preset: MobilePreset) {
    setMobilePreset(preset);
    if (preset === "performance") {
      setParticleDensity(0.4);
      setGlowIntensity(0.5);
      setParallaxIntensity(0.3);
    } else if (preset === "balanced") {
      setParticleDensity(0.75);
      setGlowIntensity(0.85);
      setParallaxIntensity(0.7);
    } else {
      setParticleDensity(1);
      setGlowIntensity(1);
      setParallaxIntensity(1);
    }
  }

  return (
    <div className="flex max-w-3xl flex-col gap-10">
      <div>
        <h1 className="font-display text-2xl text-ivory">Configurações</h1>
        <p className="mt-1 font-sans text-sm text-silver/60">
          Controla o comportamento real da experiência. Com tudo no padrão, o site continua
          exatamente como já está hoje.
        </p>
      </div>

      {/* VISÃO GERAL — só leitura, calculada no servidor */}
      <section className="flex flex-col gap-3 rounded-xl border border-silver/15 bg-deep-purple/40 p-4">
        <h2 className="font-display text-lg text-ivory">Visão geral</h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <StatusDot ok={experienceActive} label="Experiência ativa" />
          <StatusDot ok label="Banco conectado" />
          <StatusDot ok={overview.backgroundMusicConfigured} label="Áudio configurado" />
          <StatusDot ok={overview.mainPhotoConfigured} label="Foto principal carregada" />
          <StatusDot ok={overview.chaptersConfigured >= 5} label="Todos os capítulos disponíveis" />
          <StatusDot ok={!maintenanceMode} label="Fora do modo manutenção" />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <p className="font-display text-xl text-ivory">{overview.totalSessions}</p>
            <p className="font-sans text-xs text-silver/60">Sessões totais</p>
          </div>
          <div>
            <p className="font-display text-xl text-ivory">{overview.sessionsInProgress}</p>
            <p className="font-sans text-xs text-silver/60">Em andamento</p>
          </div>
          <div>
            <p className="font-display text-xl text-ivory">{overview.averageProgressPercent}%</p>
            <p className="font-sans text-xs text-silver/60">Progresso médio</p>
          </div>
          <div>
            <p className="font-display text-xl text-ivory">{overview.giftsUnlocked}</p>
            <p className="font-sans text-xs text-silver/60">Presentes desbloqueados</p>
          </div>
        </div>
        <p className="font-sans text-xs text-silver/50">
          Última atividade: {formatDate(overview.lastActivityAt)}
        </p>
      </section>

      {/* SESSÕES — painel de auditoria completo, atrás de uma segunda senha */}
      <section className="flex flex-col gap-2 rounded-xl border border-silver/15 bg-deep-purple/40 p-4">
        <h2 className="font-display text-lg text-ivory">Sessões</h2>
        <p className="font-sans text-xs text-silver/60">
          Central de auditoria da experiência: acessos, dispositivos, capítulos, quiz, tentativas
          de código e a timeline completa de cada sessão. Protegida por uma senha extra, além do
          login deste painel.
        </p>
        <Link
          href="/admin/sessoes"
          className="mt-1 self-start rounded-full border border-lilac/40 px-5 py-2 font-sans text-sm text-lilac transition duration-150 hover:bg-lilac/10 active:scale-95"
        >
          Abrir painel de Sessões →
        </Link>
      </section>

      <form action={formAction} className="flex flex-col gap-10">
        {/* EXPERIÊNCIA */}
        <section className="flex flex-col gap-1 rounded-xl border border-silver/15 bg-deep-purple/40 p-4">
          <h2 className="mb-2 font-display text-lg text-ivory">Experiência</h2>
          <Switch
            name="experienceActive"
            checked={experienceActive}
            onChange={setExperienceActive}
            label="Experiência ativa"
            description="Desligar não bloqueia ninguém — use o modo manutenção abaixo para isso."
          />
          <Switch
            name="allowNewSessions"
            checked={allowNewSessions}
            onChange={setAllowNewSessions}
            label="Permitir novas sessões"
            description="Quem já estiver jogando continua normalmente; só bloqueia visitantes novos."
          />
          <Switch
            name="animationsEnabled"
            checked={animationsEnabled}
            onChange={setAnimationsEnabled}
            label="Mostrar animações"
            description="Desliga estrelas, partículas e brilhos de fundo em todo o site."
          />
          <Switch
            name="particlesEnabled"
            checked={particlesEnabled}
            onChange={setParticlesEnabled}
            label="Mostrar partículas"
            description="Mais específico que animações: só as estrelas/partículas flutuantes."
          />
          <Switch
            name="backgroundMusicEnabled"
            checked={backgroundMusicEnabled}
            onChange={setBackgroundMusicEnabled}
            label="Reproduzir música de fundo"
            description="Usa a URL definida em Conteúdo. Toca a partir do primeiro toque na tela (bloqueio de autoplay do navegador)."
          />
        </section>

        {/* APARÊNCIA */}
        <section className="flex flex-col gap-1 rounded-xl border border-silver/15 bg-deep-purple/40 p-4">
          <h2 className="mb-2 font-display text-lg text-ivory">Aparência</h2>
          <Slider
            name="particleDensity"
            value={particleDensity}
            min={0}
            max={1}
            onChange={setParticleDensity}
            label="Quantidade de partículas"
            description="Define quantas estrelas/partículas aparecem no fundo da experiência."
          />
          <Slider
            name="glowIntensity"
            value={glowIntensity}
            min={0}
            max={1}
            onChange={setGlowIntensity}
            label="Intensidade do brilho"
            description="Nebulosa e brilhos ao redor de fotos e cartões."
          />
          <Slider
            name="parallaxIntensity"
            value={parallaxIntensity}
            min={0}
            max={1}
            onChange={setParallaxIntensity}
            label="Intensidade do parallax"
            description="O quanto o fundo reage ao mouse (desktop)."
          />
        </section>

        {/* MOBILE */}
        <section className="flex flex-col gap-3 rounded-xl border border-silver/15 bg-deep-purple/40 p-4">
          <h2 className="font-display text-lg text-ivory">Mobile</h2>
          <p className="font-sans text-xs text-silver/60">
            Um preset ajusta partículas, brilho e parallax juntos — os sliders de Aparência acima
            continuam podendo ser ajustados um a um depois.
          </p>
          <input type="hidden" name="mobilePreset" value={mobilePreset} />
          <div className="flex flex-wrap gap-2">
            {(["performance", "balanced", "quality"] as MobilePreset[]).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => applyMobilePreset(preset)}
                className={`rounded-full border px-4 py-1.5 font-sans text-xs transition duration-150 active:scale-95 ${
                  mobilePreset === preset
                    ? "border-lilac bg-lilac/15 text-lilac"
                    : "border-silver/30 text-ivory hover:border-lilac/50"
                }`}
              >
                {preset === "performance" && "Performance máxima"}
                {preset === "balanced" && "Balanceado"}
                {preset === "quality" && "Qualidade máxima"}
              </button>
            ))}
          </div>
        </section>

        {/* NAVEGAÇÃO / ENCERRAMENTO */}
        <section className="flex flex-col gap-1 rounded-xl border border-silver/15 bg-deep-purple/40 p-4">
          <h2 className="mb-2 font-display text-lg text-ivory">Navegação e encerramento</h2>
          <label className={labelClass}>
            Tempo até o botão &quot;Retornar ao início&quot; aparecer no encerramento (segundos)
            <input
              type="number"
              name="closingButtonDelaySeconds"
              min={0}
              max={120}
              value={closingButtonDelaySeconds}
              onChange={(event) => setClosingButtonDelaySeconds(Number(event.target.value))}
              className={`${inputClass} max-w-[10rem]`}
            />
          </label>
        </section>

        {/* MANUTENÇÃO */}
        <section className="flex flex-col gap-3 rounded-xl border border-silver/15 bg-deep-purple/40 p-4">
          <h2 className="font-display text-lg text-ivory">Manutenção</h2>
          <Switch
            name="maintenanceMode"
            checked={maintenanceMode}
            onChange={setMaintenanceMode}
            label="Modo manutenção"
            description="Bloqueia o site inteiro para visitantes (você continua acessando normalmente)."
          />
          <label className={labelClass}>
            Mensagem de manutenção
            <textarea
              name="maintenanceMessage"
              value={maintenanceMessage}
              onChange={(event) => setMaintenanceMessage(event.target.value)}
              rows={2}
              className={inputClass}
            />
          </label>
        </section>

        {/* SEGURANÇA — só status, nunca segredos */}
        <section className="flex flex-col gap-2 rounded-xl border border-silver/15 bg-deep-purple/40 p-4">
          <h2 className="font-display text-lg text-ivory">Segurança</h2>
          <StatusDot ok label="Autenticação admin ativa (senha + cookie assinado)" />
          <StatusDot ok label="Banco de dados: RLS habilitado em todas as tabelas" />
          <StatusDot ok label="Chaves e segredos guardados só no servidor" />
        </section>

        {state.error && <p className="font-sans text-sm text-rose">{state.error}</p>}
        {state.success && (
          <p className="font-sans text-sm text-lilac">✓ Configurações salvas.</p>
        )}

        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={pending} className={submitClass}>
            {pending ? "Salvando..." : "Salvar alterações"}
          </button>
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="font-sans text-sm text-silver/60 underline transition duration-150 hover:text-rose active:opacity-60"
          >
            Restaurar padrão
          </button>
        </div>
      </form>

      <Modal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Restaurar configurações padrão?"
        description="Isso apaga todos os ajustes desta aba (aparência, animações, manutenção, etc.) e volta ao comportamento original do site. Não afeta capítulos, perguntas, presentes ou progresso de ninguém."
      >
        <form action={resetAction} className="flex flex-col gap-4">
          {resetState.error && <p className="font-sans text-sm text-rose">{resetState.error}</p>}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="rounded-full border border-silver/30 px-5 py-2 font-sans text-sm text-ivory transition duration-150 hover:border-lilac active:scale-95"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={resetPending}
              className="rounded-full bg-rose px-5 py-2 font-sans text-sm text-night transition duration-150 active:scale-95 disabled:opacity-50"
            >
              {resetPending ? "Restaurando..." : "Sim, restaurar"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
