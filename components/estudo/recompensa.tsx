"use client";

import { Carimbo, Selo } from "@/components/ui/selos";
import type { ResultadoAtividade } from "@/lib/gamificacao-server";

/** Feedback de recompensa: discreto, aparece só depois da resposta. */
export function Recompensa({ r, topicoConcluido }: { r: ResultadoAtividade | null; topicoConcluido?: boolean }) {
  if (!r) return null;
  return (
    <div className="flex flex-wrap items-center gap-3">
      {r.xpGanho > 0 && <Carimbo cor="dourado" animar>+{r.xpGanho} XP</Carimbo>}
      {r.moedasGanhas > 0 && <Carimbo cor="terracota" animar>+{r.moedasGanhas} moedas</Carimbo>}
      {r.subiuNivel && <Carimbo cor="musgo" animar className="text-sm">Nível {r.subiuNivel}!</Carimbo>}
      {topicoConcluido && <Carimbo cor="musgo" animar>Tópico concluído · o token avançou</Carimbo>}
      {r.novasConquistas.map((c) => (
        <span key={c.nome} className="animar-carimbo flex items-center gap-2">
          <Selo simbolo={c.simbolo} tamanho={44} />
          <span className="text-sm font-semibold">Conquista: {c.nome}</span>
        </span>
      ))}
    </div>
  );
}
