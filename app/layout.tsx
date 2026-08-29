import type { Metadata } from "next";
import { Cormorant_Garamond, Jost, Playfair_Display, Manrope } from "next/font/google";
import { ResetProgressButton } from "@/components/ui/ResetProgressButton";
import { JourneyProgressBar } from "@/components/layout/JourneyProgressBar";
import { PageTransition } from "@/components/layout/PageTransition";
import { AnswerCachePrimer } from "@/components/layout/AnswerCachePrimer";
import { ConditionalStarBackground } from "@/components/layout/ConditionalStarBackground";
import { HeartEasterEgg } from "@/components/effects/HeartEasterEgg";
import { SiteSettingsProvider } from "@/components/settings/SiteSettingsContext";
import { BackgroundMusicPlayer } from "@/components/audio/BackgroundMusicPlayer";
import { ExperienceMusicProvider } from "@/components/audio/ExperienceMusicProvider";
import { DeviceInfoBeacon } from "@/components/tracking/DeviceInfoBeacon";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

// Usadas apenas na experiência inicial (Tela 1 / Tela de preparação) — ver
// components/home. O restante do site continua em Cormorant + Jost. Como
// são declaradas aqui no layout raiz, todo carregamento de página ganha um
// <link rel="preload"> para elas por padrão — mesmo nas páginas que nunca
// chegam a usá-las (capítulos, presentes, carta, encerramento...). Como
// não são a fonte principal de nenhuma tela fora da abertura, preload:false
// evita competir por banda com o que a página atual realmente precisa.
const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  preload: false,
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  preload: false,
});

export const metadata: Metadata = {
  title: "O Universo de Sofia",
  description: "Uma experiência para Sofia.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${cormorant.variable} ${jost.variable} ${playfair.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-night text-ivory">
        <SiteSettingsProvider>
          <ExperienceMusicProvider>
            <ConditionalStarBackground />
            <AnswerCachePrimer />
            <DeviceInfoBeacon />
            <JourneyProgressBar />
            <BackgroundMusicPlayer />
            <PageTransition>{children}</PageTransition>
            <ResetProgressButton />
            <HeartEasterEgg />
          </ExperienceMusicProvider>
        </SiteSettingsProvider>
      </body>
    </html>
  );
}
