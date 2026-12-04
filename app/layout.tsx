import type { Metadata, Viewport } from "next";
import { Fraunces, Sora, IBM_Plex_Mono } from "next/font/google";
import { AvisoDemo } from "@/components/shell/aviso-demo";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", axes: ["SOFT", "WONK", "opsz"] });
const sora = Sora({ subsets: ["latin"], variable: "--font-sora" });
const plex = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex-mono" });

export const metadata: Metadata = {
  title: { default: "Curis · A jornada do concurseiro", template: "%s · Curis" },
  description: "Transforme o edital e seu material em plano de estudos, questões, flashcards e simulados. Tudo como uma jornada.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Curis", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#F6EEDD",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${fraunces.variable} ${sora.variable} ${plex.variable}`}>
      <body className="min-h-dvh">
        <AvisoDemo />
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}))}`,
          }}
        />
      </body>
    </html>
  );
}
