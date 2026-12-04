"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BookOpenText, CalendarRange, Castle, Layers, Map, Menu, NotebookPen, Repeat2, ScrollText, Settings, Trophy, UserRound, X,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const ITENS_NAV = [
  { href: "/dashboard", nome: "Mapa", icone: Map },
  { href: "/meus-concursos", nome: "Concursos", icone: ScrollText },
  { href: "/plano", nome: "Plano", icone: CalendarRange },
  { href: "/estudar", nome: "Estudar", icone: BookOpenText },
  { href: "/questoes", nome: "Questões", icone: NotebookPen },
  { href: "/flashcards", nome: "Flashcards", icone: Layers },
  { href: "/revisao", nome: "Revisão", icone: Repeat2 },
  { href: "/simulado", nome: "Simulado", icone: Castle },
  { href: "/ranking", nome: "Liga", icone: Trophy },
  { href: "/perfil", nome: "Perfil", icone: UserRound },
  { href: "/configuracoes", nome: "Ajustes", icone: Settings },
];

const MOBILE = ["/dashboard", "/estudar", "/revisao", "/simulado"];

function ativo(path: string, href: string) {
  return path === href || path.startsWith(href + "/") || (href === "/meus-concursos" && path.startsWith("/concurso/"));
}

export function NavLateral({ revisoesHoje }: { revisoesHoje: number }) {
  const path = usePathname();
  return (
    <nav className="hidden w-56 shrink-0 flex-col gap-1 border-r-2 border-dashed border-tinta/30 px-3 py-6 lg:flex">
      <Link href="/dashboard" className="mb-6 px-3 font-titulo text-2xl font-bold">
        Curis
      </Link>
      {ITENS_NAV.map(({ href, nome, icone: Icone }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex items-center gap-3 rounded-[10px_13px_9px_12px] px-3 py-2 text-sm font-medium transition-colors",
            ativo(path, href) ? "border-2 border-tinta bg-creme shadow-papel" : "border-2 border-transparent hover:bg-tinta/5",
          )}
        >
          <Icone className="size-[18px]" strokeWidth={2.25} />
          {nome}
          {href === "/revisao" && revisoesHoje > 0 && (
            <span className="ml-auto rounded-full bg-correcao px-1.5 font-mono text-[11px] text-creme">{revisoesHoje}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}

export function NavInferior({ revisoesHoje }: { revisoesHoje: number }) {
  const path = usePathname();
  const [aberto, setAberto] = useState(false);
  const itens = ITENS_NAV.filter((i) => MOBILE.includes(i.href));
  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t-2 border-tinta bg-creme pb-[env(safe-area-inset-bottom)] lg:hidden">
        {itens.map(({ href, nome, icone: Icone }) => (
          <Link key={href} href={href} className={cn("relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px]", ativo(path, href) ? "font-bold text-terracota" : "text-tinta/80")}>
            <Icone className="size-5" strokeWidth={2.25} />
            {nome}
            {href === "/revisao" && revisoesHoje > 0 && <span className="absolute right-[28%] top-1 size-2 rounded-full bg-correcao" />}
          </Link>
        ))}
        <button onClick={() => setAberto(true)} className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] text-tinta/80">
          <Menu className="size-5" strokeWidth={2.25} />
          Mais
        </button>
      </nav>
      {aberto && (
        <div className="fixed inset-0 z-50 bg-tinta/40 lg:hidden" onClick={() => setAberto(false)}>
          <div className="absolute inset-x-0 bottom-0 rounded-t-2xl border-t-2 border-tinta bg-creme p-4 pb-8" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <span className="font-titulo text-lg font-semibold">Navegar</span>
              <button onClick={() => setAberto(false)} aria-label="Fechar">
                <X className="size-5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {ITENS_NAV.map(({ href, nome, icone: Icone }) => (
                <Link key={href} href={href} onClick={() => setAberto(false)} className={cn("flex flex-col items-center gap-1 rounded-xl border-2 p-3 text-xs", ativo(path, href) ? "border-tinta bg-pergaminho" : "border-dashed border-tinta/30")}>
                  <Icone className="size-5" strokeWidth={2.25} />
                  {nome}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
