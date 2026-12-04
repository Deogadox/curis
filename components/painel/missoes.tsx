"use client";

import { useTransition } from "react";
import { resgatarMissao } from "@/app/actions/gamificacao";
import { Carimbo, Moeda } from "@/components/ui/selos";
import { cn } from "@/lib/utils";

export type MissaoView = { codigo: string; tipo: "diaria" | "semanal"; nome: string; meta: number; valor: number; xp: number; moedas: number; resgatada: boolean };

export function Missoes({ missoes }: { missoes: MissaoView[] }) {
  const [pendente, start] = useTransition();
  return (
    <ul className="space-y-2">
      {missoes.map((m) => {
        const feita = m.valor >= m.meta;
        return (
          <li key={m.codigo} className={cn("relative rounded-lg border-2 px-3 py-2", m.resgatada ? "border-musgo/50 bg-musgo/5" : "border-dashed border-tinta/30")}>
            <div className="flex items-center justify-between gap-2">
              <span className={cn("text-sm", m.resgatada && "text-tinta/60")}>{m.nome}</span>
              <span className="shrink-0 font-mono text-xs">
                {Math.min(m.valor, m.meta)}/{m.meta}
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-tinta/10">
                <div className="h-full bg-dourado" style={{ width: `${Math.min(100, (100 * m.valor) / m.meta)}%` }} />
              </div>
              <span className="font-mono text-[11px] text-terra">+{m.xp} XP</span>
              <Moeda valor={m.moedas} className="text-[11px]" />
            </div>
            {m.resgatada ? (
              <Carimbo cor="musgo" className="absolute -top-2 right-2 bg-creme text-[10px]">resgatada</Carimbo>
            ) : feita ? (
              <button
                disabled={pendente}
                onClick={() => start(async () => { await resgatarMissao(m.codigo); })}
                className="absolute -top-2.5 right-2 rotate-[-6deg] rounded border-2 border-terracota bg-creme px-2 text-[11px] font-bold uppercase tracking-wide text-terracota"
              >
                Resgatar
              </button>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
