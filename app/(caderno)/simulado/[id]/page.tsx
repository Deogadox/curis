import Link from "next/link";
import { notFound } from "next/navigation";
import { MiniTrilha } from "@/components/shell/mini-trilha";
import { Botao } from "@/components/ui/botao";
import { Carimbo } from "@/components/ui/selos";
import { requireUser } from "@/lib/supabase/server";
import type { Questao, Simulado } from "@/lib/tipos";
import { cn } from "@/lib/utils";
import { ExecutarSimulado } from "./executar";

export const metadata = { title: "Simulado" };

export default async function SimuladoIdPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const { data } = await supabase.from("simulados").select("*").eq("id", id).single();
  if (!data) notFound();
  const sim = data as Simulado;
  const { data: qs } = await supabase.from("questoes").select("*, disciplinas(nome), materiais(titulo)").in("id", sim.questao_ids);
  const porId = new Map((qs ?? []).map((q) => [q.id, q]));
  const questoes = sim.questao_ids.map((qid) => porId.get(qid)).filter(Boolean) as (Questao & { disciplinas: { nome: string } | null; materiais: { titulo: string } | null })[];

  if (sim.status !== "finalizado") {
    return (
      <ExecutarSimulado
        simulado={{ id: sim.id, titulo: sim.titulo, duracaoMin: sim.duracao_min, tempoGasto: sim.tempo_gasto_seg, respostas: sim.respostas, pausado: sim.status === "pausado" }}
        questoes={questoes.map((q) => ({ id: q.id, enunciado: q.enunciado, alternativas: q.alternativas, banca: q.banca, disciplina: q.disciplinas?.nome ?? "" }))}
      />
    );
  }

  const r = sim.resultado!;
  const pct = Math.round((100 * (sim.acertos ?? 0)) / Math.max(1, sim.total ?? 1));
  const min = Math.floor(sim.tempo_gasto_seg / 60);
  return (
    <div className="space-y-8">
      <MiniTrilha disciplina="Simulado" topico={sim.titulo} pct={pct} />
      <div className="text-center">
        <Carimbo cor={pct >= 70 ? "musgo" : pct >= 50 ? "dourado" : "correcao"} className="text-xl" animar>
          {sim.acertos}/{sim.total} · {pct}%
        </Carimbo>
        <h1 className="mt-4 text-3xl font-bold">{pct >= 70 ? "O castelo caiu!" : pct >= 50 ? "Cerco quase completo" : "O castelo resistiu desta vez"}</h1>
        <p className="mt-1 font-mono text-sm text-tinta/70">
          {min} min · +{r.xpGanho} XP{r.topicosAvancados ? ` · ${r.topicosAvancados} tópico(s) avançaram no mapa` : ""}
        </p>
      </div>

      <section>
        <h2 className="mb-3 font-titulo text-xl font-semibold">Ranking de acertos por disciplina</h2>
        <table className="w-full text-sm">
          <tbody>
            {[...r.porDisciplina].sort((a, b) => b.acertos / b.total - a.acertos / a.total).map((d, i) => {
              const p = Math.round((100 * d.acertos) / Math.max(1, d.total));
              return (
                <tr key={d.nome} className="border-b border-dashed border-tinta/20">
                  <td className="w-8 py-2 font-mono text-tinta/60">{i + 1}º</td>
                  <td className="py-2">{d.nome}</td>
                  <td className="w-40">
                    <div className="h-2.5 overflow-hidden rounded-full border-2 border-tinta bg-creme">
                      <div className={cn("h-full", p >= 70 ? "bg-musgo" : p >= 50 ? "bg-dourado" : "bg-correcao")} style={{ width: `${p}%` }} />
                    </div>
                  </td>
                  <td className="w-24 text-right font-mono">{d.acertos}/{d.total} · {p}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border-2 border-musgo bg-musgo/5 p-4">
          <p className="font-titulo text-lg font-semibold text-musgo">Pontos fortes</p>
          <p className="mt-1 text-sm">{r.fortes.length ? r.fortes.join(", ") : "Nenhuma disciplina acima de 70% ainda."}</p>
        </div>
        <div className="rounded-xl border-2 border-correcao bg-correcao/5 p-4">
          <p className="font-titulo text-lg font-semibold text-correcao">Pontos fracos</p>
          <p className="mt-1 text-sm">{r.fracos.length ? `${r.fracos.join(", ")}. Seu plano de estudos vai priorizar essas disciplinas.` : "Nenhuma disciplina abaixo de 50%."}</p>
        </div>
      </div>

      <section>
        <h2 className="mb-3 font-titulo text-xl font-semibold">Correção</h2>
        <ol className="space-y-5">
          {questoes.map((q, i) => {
            const resp = sim.respostas[q.id];
            const ok = resp === q.gabarito;
            return (
              <li key={q.id} className="border-b-2 border-dashed border-tinta/15 pb-4">
                <p className="font-mono text-xs text-tinta/60">
                  {i + 1}. {q.disciplinas?.nome} · <span className={ok ? "text-musgo" : "text-correcao"}>{ok ? "acertou" : resp ? `marcou ${resp}` : "em branco"}</span> · gabarito {q.gabarito}
                </p>
                <p className="mt-1 whitespace-pre-line">{q.enunciado}</p>
                <details className="mt-2 text-sm">
                  <summary className="cursor-pointer font-semibold text-terracota">Ver explicação</summary>
                  <p className="mt-2 whitespace-pre-line">{q.explicacao}</p>
                  {q.fonte_trecho && (
                    <p className="mt-2 text-tinta/70">
                      Fonte: {q.materiais?.titulo ?? "material"}{q.fonte_pagina ? `, pág. ${q.fonte_pagina}` : ""}: <mark>“{q.fonte_trecho}”</mark>
                    </p>
                  )}
                </details>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="flex flex-wrap gap-3">
        <Botao asChild variante="terracota">
          <Link href="/dashboard">Ver avanço no mapa</Link>
        </Botao>
        <Botao asChild variante="contorno">
          <Link href="/revisao">Revisar erradas</Link>
        </Botao>
      </div>
    </div>
  );
}
