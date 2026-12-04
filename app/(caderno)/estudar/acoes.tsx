"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { BookOpenText, Layers, NotebookPen, Sparkles } from "lucide-react";
import { gerarResumoAction } from "@/app/actions/estudo";
import { alternarTopico } from "@/app/(jornada)/meus-concursos/actions";
import { Botao } from "@/components/ui/botao";
import { Aviso } from "@/components/ui/papel";
import { useTempoEstudo } from "@/components/estudo/use-tempo";

export function AcoesTopico({ topicoId, disciplinaId, nQuestoes, nCards, temMaterial }: { topicoId: string; disciplinaId: string; nQuestoes: number; nCards: number; temMaterial: boolean }) {
  useTempoEstudo(topicoId, "leitura");
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Link href={`/questoes?praticar=1&disciplina=${disciplinaId}&topico=${topicoId}`} className={`rounded-xl border-2 border-tinta bg-creme p-4 shadow-papel ${nQuestoes ? "" : "pointer-events-none opacity-50"}`}>
        <NotebookPen className="size-5 text-terracota" />
        <p className="mt-2 font-semibold">Resolver questões</p>
        <p className="font-mono text-xs text-tinta/60">{nQuestoes} disponíveis</p>
      </Link>
      <Link href={`/flashcards?estudar=1&disciplina=${disciplinaId}&topico=${topicoId}`} className={`rounded-xl border-2 border-tinta bg-creme p-4 shadow-papel ${nCards ? "" : "pointer-events-none opacity-50"}`}>
        <Layers className="size-5 text-musgo" />
        <p className="mt-2 font-semibold">Flashcards</p>
        <p className="font-mono text-xs text-tinta/60">{nCards} cartões</p>
      </Link>
      <Link href={`/questoes?gerar=1&disciplina=${disciplinaId}&topico=${topicoId}`} className={`rounded-xl border-2 border-dashed border-tinta/50 p-4 ${temMaterial ? "" : "pointer-events-none opacity-50"}`}>
        <Sparkles className="size-5 text-dourado" />
        <p className="mt-2 font-semibold">Gerar questões</p>
        <p className="font-mono text-xs text-tinta/60">do seu material</p>
      </Link>
    </div>
  );
}

export function BotaoResumo({ topicoId, temResumo }: { topicoId: string; temResumo: boolean }) {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, start] = useTransition();
  return (
    <div className="flex flex-col items-end gap-2">
      <Botao
        tamanho="p"
        variante={temResumo ? "fantasma" : "musgo"}
        disabled={pendente}
        onClick={() =>
          start(async () => {
            setErro(null);
            const r = await gerarResumoAction(topicoId);
            if (r.erro) setErro(r.erro);
            router.refresh();
          })
        }
      >
        <BookOpenText /> {pendente ? "Escrevendo resumo…" : temResumo ? "Refazer resumo" : "Gerar resumo"}
      </Botao>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
    </div>
  );
}

export function MarcarConcluido({ topicoId }: { topicoId: string }) {
  const router = useRouter();
  const [pendente, start] = useTransition();
  return (
    <Botao tamanho="p" variante="contorno" disabled={pendente} onClick={() => start(async () => { await alternarTopico(topicoId, true); router.refresh(); })}>
      Marcar como concluído
    </Botao>
  );
}
