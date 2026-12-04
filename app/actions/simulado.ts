"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getConcursoAtivo } from "@/lib/dados";
import { MOEDAS, XP } from "@/lib/gamificacao";
import { registrarAtividade } from "@/lib/gamificacao-server";
import { proximaRevisao } from "@/lib/revisao";
import { requireUser } from "@/lib/supabase/server";
import type { ResultadoSimulado } from "@/lib/tipos";

/** Distribui N questões entre as disciplinas pela proporção do edital (nº de questões × peso). */
function distribuir(total: number, discs: { id: string; fator: number; disponiveis: number }[]) {
  const soma = discs.reduce((s, d) => s + d.fator, 0) || 1;
  const alvo = discs.map((d) => ({ ...d, n: Math.floor((total * d.fator) / soma), resto: ((total * d.fator) / soma) % 1 }));
  let faltam = total - alvo.reduce((s, d) => s + d.n, 0);
  for (const d of [...alvo].sort((a, b) => b.resto - a.resto)) {
    if (faltam <= 0) break;
    d.n++;
    faltam--;
  }
  // se uma disciplina não tem questões suficientes, repassa a sobra para as outras
  let sobra = 0;
  for (const d of alvo) {
    if (d.n > d.disponiveis) {
      sobra += d.n - d.disponiveis;
      d.n = d.disponiveis;
    }
  }
  for (const d of alvo) {
    const extra = Math.min(sobra, d.disponiveis - d.n);
    d.n += extra;
    sobra -= extra;
  }
  return new Map(alvo.map((d) => [d.id, d.n]));
}

export async function criarSimulado(p: { titulo: string; total: number; duracaoMin: number; disciplinaIds: string[] }): Promise<{ erro: string } | void> {
  const { supabase, user } = await requireUser();
  const concurso = await getConcursoAtivo(supabase, user.id);
  if (!concurso) return { erro: "Cadastre um edital primeiro." };
  const discs = concurso.disciplinas.filter((d) => p.disciplinaIds.includes(d.id));
  if (!discs.length) return { erro: "Escolha ao menos uma disciplina." };

  const { data: qs } = await supabase
    .from("questoes")
    .select("id, disciplina_id")
    .eq("concurso_id", concurso.id)
    .eq("denunciada", false)
    .in("disciplina_id", discs.map((d) => d.id));
  const { data: feitas } = await supabase.from("tentativas_questoes").select("questao_id").eq("user_id", user.id);
  const jaFeitas = new Set((feitas ?? []).map((f) => f.questao_id));

  const porDisc = new Map<string, string[]>();
  for (const q of qs ?? []) {
    const l = porDisc.get(q.disciplina_id) ?? [];
    l.push(q.id);
    porDisc.set(q.disciplina_id, l);
  }
  const totalDisponivel = (qs ?? []).length;
  if (!totalDisponivel) return { erro: "Ainda não há questões nessas disciplinas. Gere questões a partir do seu material primeiro." };
  const total = Math.min(Math.max(1, p.total), totalDisponivel);

  const cotas = distribuir(
    total,
    discs.map((d) => ({ id: d.id, fator: (d.num_questoes || 1) * Number(d.peso || 1), disponiveis: porDisc.get(d.id)?.length ?? 0 })),
  );
  const escolhidas: string[] = [];
  for (const d of discs) {
    const lista = (porDisc.get(d.id) ?? []).sort(() => Math.random() - 0.5);
    lista.sort((a, b) => Number(jaFeitas.has(a)) - Number(jaFeitas.has(b))); // inéditas primeiro
    escolhidas.push(...lista.slice(0, cotas.get(d.id) ?? 0));
  }

  const { data: sim, error } = await supabase
    .from("simulados")
    .insert({
      user_id: user.id,
      concurso_id: concurso.id,
      titulo: p.titulo || `Simulado ${new Date().toLocaleDateString("pt-BR")}`,
      questao_ids: escolhidas,
      duracao_min: Math.min(600, Math.max(5, p.duracaoMin)),
      total: escolhidas.length,
    })
    .select("id")
    .single();
  if (error || !sim) return { erro: error?.message ?? "Erro ao criar o simulado." };
  redirect(`/simulado/${sim.id}`);
}

export async function salvarProgressoSimulado(id: string, respostas: Record<string, string>, tempoGastoSeg: number, pausado: boolean) {
  const { supabase } = await requireUser();
  await supabase
    .from("simulados")
    .update({ respostas, tempo_gasto_seg: Math.round(tempoGastoSeg), status: pausado ? "pausado" : "em_andamento" })
    .eq("id", id)
    .neq("status", "finalizado");
}

export async function finalizarSimulado(id: string, respostas: Record<string, string>, tempoGastoSeg: number) {
  const { supabase, user } = await requireUser();
  const { data: sim } = await supabase.from("simulados").select("*").eq("id", id).single();
  if (!sim) throw new Error("Simulado não encontrado");
  if (sim.status === "finalizado") redirect(`/simulado/${id}`);

  const { data: qs } = await supabase.from("questoes").select("id, gabarito, disciplina_id, topico_id").in("id", sim.questao_ids);
  const { data: discs } = await supabase.from("disciplinas").select("id, nome").eq("concurso_id", sim.concurso_id);
  const nomeDisc = new Map((discs ?? []).map((d) => [d.id, d.nome]));

  const tentativas = [];
  const por = new Map<string, { acertos: number; total: number }>();
  let acertos = 0;
  const erradas: { id: string; topico_id: string | null }[] = [];
  for (const q of qs ?? []) {
    const resp = respostas[q.id];
    const correta = resp === q.gabarito;
    if (correta) acertos++;
    const k = q.disciplina_id ?? "";
    const s = por.get(k) ?? { acertos: 0, total: 0 };
    s.total++;
    if (correta) s.acertos++;
    por.set(k, s);
    if (resp) {
      tentativas.push({ user_id: user.id, questao_id: q.id, topico_id: q.topico_id, disciplina_id: q.disciplina_id, simulado_id: id, resposta: resp, correta, tempo_seg: 0 });
    }
    if (!correta) erradas.push({ id: q.id, topico_id: q.topico_id });
  }
  if (tentativas.length) await supabase.from("tentativas_questoes").insert(tentativas);

  // erradas entram na revisão espaçada
  if (erradas.length) {
    const prox = proximaRevisao(null, 1);
    await supabase.from("revisoes").upsert(
      erradas.map((e) => ({ user_id: user.id, item_tipo: "questao", item_id: e.id, topico_id: e.topico_id, etapa: 0, facilidade: 2.3, proxima_em: prox.proxima_em, ultima_em: new Date().toISOString(), ativa: true })),
      { onConflict: "user_id,item_tipo,item_id" },
    );
  }

  // avanço no mapa: tópicos com 5+ questões e 70%+ de acerto ficam concluídos
  let topicosAvancados = 0;
  const topicos = [...new Set((qs ?? []).map((q) => q.topico_id).filter(Boolean))] as string[];
  if (topicos.length) {
    const { data: tent } = await supabase.from("tentativas_questoes").select("topico_id, correta").eq("user_id", user.id).in("topico_id", topicos);
    for (const t of topicos) {
      const l = (tent ?? []).filter((x) => x.topico_id === t);
      if (l.length >= 5 && l.filter((x) => x.correta).length / l.length >= 0.7) {
        const { data: up } = await supabase.from("topicos").update({ concluido: true, concluido_em: new Date().toISOString() }).eq("id", t).eq("concluido", false).select("id");
        if (up?.length) topicosAvancados++;
      }
    }
  }

  const porDisciplina = [...por.entries()].map(([k, v]) => ({ disciplina_id: k || null, nome: nomeDisc.get(k) ?? "Outras", ...v }));
  const pct = (d: { acertos: number; total: number }) => d.acertos / Math.max(1, d.total);
  const xpBase = XP.simulado + acertos * 2;
  const atividade = await registrarAtividade(supabase, user.id, [{ tipo: "simulado", xp: xpBase, moedas: MOEDAS.simulado, referencia: id }]);

  const resultado: ResultadoSimulado = {
    porDisciplina,
    fortes: porDisciplina.filter((d) => pct(d) >= 0.7).map((d) => d.nome),
    fracos: porDisciplina.filter((d) => pct(d) < 0.5).map((d) => d.nome),
    xpGanho: atividade.xpGanho,
    topicosAvancados,
  };

  await supabase
    .from("simulados")
    .update({ status: "finalizado", respostas, tempo_gasto_seg: Math.round(tempoGastoSeg), acertos, total: sim.questao_ids.length, resultado, finalizado_em: new Date().toISOString() })
    .eq("id", id);
  // conquista de 90% depende do simulado já finalizado
  await registrarAtividade(supabase, user.id, []);
  revalidatePath("/", "layout");
  redirect(`/simulado/${id}`);
}

export async function excluirSimulado(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("simulados").delete().eq("id", id);
  revalidatePath("/simulado");
}
