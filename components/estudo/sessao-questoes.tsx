"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Botao } from "@/components/ui/botao";
import { Carimbo } from "@/components/ui/selos";
import { QuestaoCard, type QuestaoComFonte } from "./questao-card";
import { useTempoEstudo } from "./use-tempo";

export function SessaoQuestoes({
  questoes,
  origem = "estudo",
  topicoId = null,
  voltarHref = "/questoes",
}: {
  questoes: QuestaoComFonte[];
  origem?: "estudo" | "revisao";
  topicoId?: string | null;
  voltarHref?: string;
}) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [respondida, setRespondida] = useState(false);
  const [placar, setPlacar] = useState({ certas: 0, total: 0, xp: 0 });
  const [fim, setFim] = useState(false);
  useTempoEstudo(topicoId, origem === "revisao" ? "revisao" : "questoes", !fim);

  if (!questoes.length) return null;

  if (fim) {
    const pct = Math.round((100 * placar.certas) / Math.max(1, placar.total));
    return (
      <div className="py-8 text-center">
        <Carimbo cor={pct >= 70 ? "musgo" : pct >= 50 ? "dourado" : "correcao"} className="text-lg" animar>
          {placar.certas}/{placar.total} · {pct}%
        </Carimbo>
        <p className="mt-4 font-titulo text-2xl font-semibold">Sessão concluída</p>
        <p className="mt-1 text-tinta/70">Você ganhou {placar.xp} XP. As que você errou voltam na revisão de amanhã.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Botao asChild variante="terracota">
            <Link href="/dashboard">Ver o mapa</Link>
          </Botao>
          <Botao variante="contorno" onClick={() => router.refresh()}>
            Mais questões
          </Botao>
          <Botao asChild variante="fantasma">
            <Link href={voltarHref}>Voltar</Link>
          </Botao>
        </div>
      </div>
    );
  }

  const q = questoes[i];
  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-tinta/10">
          <div className="h-full bg-tinta transition-all" style={{ width: `${(100 * (i + (respondida ? 1 : 0))) / questoes.length}%` }} />
        </div>
        <span className="font-mono text-xs text-tinta/70">
          {i + 1}/{questoes.length} · {placar.certas} certas
        </span>
      </div>
      <QuestaoCard
        key={q.id}
        questao={q}
        numero={i + 1}
        origem={origem}
        onRespondida={(r) => {
          setRespondida(true);
          setPlacar((p) => ({ certas: p.certas + (r.correta ? 1 : 0), total: p.total + 1, xp: p.xp + r.atividade.xpGanho }));
        }}
      />
      {respondida && (
        <div className="mt-6 flex justify-end">
          <Botao
            variante="terracota"
            onClick={() => {
              if (i + 1 >= questoes.length) setFim(true);
              else {
                setI(i + 1);
                setRespondida(false);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
          >
            {i + 1 >= questoes.length ? "Ver resultado" : "Próxima questão"}
          </Botao>
        </div>
      )}
    </div>
  );
}
