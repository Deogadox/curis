import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDias, hojeBR, inicioSemana } from "./datas";
import { CONQUISTAS, MOEDAS, XP, nivelDoXp, type Estatisticas, type ProgressoMissao } from "./gamificacao";

export type EventoXP = { tipo: string; xp: number; moedas?: number; referencia?: string };

export type ResultadoAtividade = {
  xpGanho: number;
  moedasGanhas: number;
  streak: number;
  subiuNivel: number | null;
  novasConquistas: { nome: string; simbolo: string }[];
};

/**
 * Registra eventos de XP, cuida da streak, bônus de dia estudado e conquistas.
 * Toda ação de estudo passa por aqui.
 */
export async function registrarAtividade(
  supabase: SupabaseClient,
  userId: string,
  eventos: EventoXP[],
): Promise<ResultadoAtividade> {
  const hoje = hojeBR();
  const { data: perfil } = await supabase
    .from("profiles")
    .select("xp, moedas, streak_atual, streak_max, ultimo_dia_estudo")
    .eq("id", userId)
    .single();
  if (!perfil) throw new Error("Perfil não encontrado");

  const todos = [...eventos];
  let streak = perfil.streak_atual ?? 0;
  let streakMax = perfil.streak_max ?? 0;

  if (perfil.ultimo_dia_estudo !== hoje) {
    streak = perfil.ultimo_dia_estudo === addDias(hoje, -1) ? streak + 1 : 1;
    streakMax = Math.max(streakMax, streak);
    todos.push({ tipo: "dia_estudado", xp: XP.dia_estudado, moedas: MOEDAS.dia_estudado, referencia: `streak:${streak}` });
  }

  const xpGanho = todos.reduce((s, e) => s + e.xp, 0);
  const moedasGanhas = todos.reduce((s, e) => s + (e.moedas ?? 0), 0);

  if (todos.length) {
    await supabase.from("xp_eventos").insert(
      todos.map((e) => ({ user_id: userId, tipo: e.tipo, xp: e.xp, moedas: e.moedas ?? 0, referencia: e.referencia ?? null, dia: hoje })),
    );
  }

  const xpNovo = perfil.xp + xpGanho;
  await supabase
    .from("profiles")
    .update({
      xp: xpNovo,
      moedas: perfil.moedas + moedasGanhas,
      streak_atual: streak,
      streak_max: streakMax,
      ultimo_dia_estudo: hoje,
    })
    .eq("id", userId);

  const novasConquistas = await verificarConquistas(supabase, userId);
  const nivelAntes = nivelDoXp(perfil.xp);
  const nivelDepois = nivelDoXp(xpNovo + novasConquistas.reduce((s, c) => s + c.xp, 0));

  return {
    xpGanho: xpGanho + novasConquistas.reduce((s, c) => s + c.xp, 0),
    moedasGanhas,
    streak,
    subiuNivel: nivelDepois > nivelAntes ? nivelDepois : null,
    novasConquistas: novasConquistas.map((c) => ({ nome: c.nome, simbolo: c.simbolo })),
  };
}

/** A streak quebra se o último dia de estudo foi antes de ontem. */
export function streakVigente(streak: number, ultimoDia: string | null) {
  if (!ultimoDia) return 0;
  const hoje = hojeBR();
  return ultimoDia === hoje || ultimoDia === addDias(hoje, -1) ? streak : 0;
}

export async function estatisticas(supabase: SupabaseClient, userId: string): Promise<Estatisticas> {
  const contar = async (tabela: string, filtro?: (q: any) => any) => {
    let q = supabase.from(tabela).select("*", { count: "exact", head: true }).eq("user_id", userId);
    if (filtro) q = filtro(q);
    const { count } = await q;
    return count ?? 0;
  };
  const [totalQuestoes, totalAcertos, revisoes, topicosConcluidos, materiais, flashcardsRevisados, perfil, sims] =
    await Promise.all([
      contar("tentativas_questoes"),
      contar("tentativas_questoes", (q) => q.eq("correta", true)),
      contar("xp_eventos", (q) => q.eq("tipo", "revisao")),
      contar("topicos", (q) => q.eq("concluido", true)),
      contar("materiais"),
      contar("xp_eventos", (q) => q.eq("tipo", "flashcard")),
      supabase.from("profiles").select("streak_max").eq("id", userId).single(),
      supabase.from("simulados").select("acertos,total").eq("user_id", userId).eq("status", "finalizado"),
    ]);
  const lista = sims.data ?? [];
  return {
    totalQuestoes,
    totalAcertos,
    revisoes,
    topicosConcluidos,
    materiais,
    flashcardsRevisados,
    streakMax: perfil.data?.streak_max ?? 0,
    simulados: lista.length,
    melhorSimuladoPct: lista.reduce((m, s) => Math.max(m, s.total ? (100 * (s.acertos ?? 0)) / s.total : 0), 0),
  };
}

async function verificarConquistas(supabase: SupabaseClient, userId: string) {
  const [{ data: ja }, stats] = await Promise.all([
    supabase.from("conquistas").select("codigo").eq("user_id", userId),
    estatisticas(supabase, userId),
  ]);
  const tem = new Set((ja ?? []).map((c) => c.codigo));
  const novas = CONQUISTAS.filter((c) => !tem.has(c.codigo) && c.atingida(stats));
  if (!novas.length) return [];

  await supabase.from("conquistas").insert(novas.map((c) => ({ user_id: userId, codigo: c.codigo })));
  await supabase.from("xp_eventos").insert(
    novas.map((c) => ({ user_id: userId, tipo: "conquista", xp: c.xp, moedas: c.moedas, referencia: c.codigo, dia: hojeBR() })),
  );
  const { data: p } = await supabase.from("profiles").select("xp,moedas").eq("id", userId).single();
  if (p) {
    await supabase
      .from("profiles")
      .update({ xp: p.xp + novas.reduce((s, c) => s + c.xp, 0), moedas: p.moedas + novas.reduce((s, c) => s + c.moedas, 0) })
      .eq("id", userId);
  }
  return novas;
}

export async function progressoMissoes(supabase: SupabaseClient, userId: string): Promise<ProgressoMissao> {
  const hoje = hojeBR();
  const semana = inicioSemana(hoje);
  const inicioHojeISO = new Date(hoje + "T00:00:00-03:00").toISOString();
  const inicioSemanaISO = new Date(semana + "T00:00:00-03:00").toISOString();

  const [tentHoje, tentSemana, eventosSemana, sessoesHoje, simSemana] = await Promise.all([
    supabase.from("tentativas_questoes").select("correta").eq("user_id", userId).gte("created_at", inicioHojeISO),
    supabase.from("tentativas_questoes").select("*", { count: "exact", head: true }).eq("user_id", userId).gte("created_at", inicioSemanaISO),
    supabase.from("xp_eventos").select("tipo, dia").eq("user_id", userId).gte("dia", semana),
    supabase.from("sessoes_estudo").select("segundos").eq("user_id", userId).eq("dia", hoje),
    supabase.from("simulados").select("*", { count: "exact", head: true }).eq("user_id", userId).eq("status", "finalizado").gte("finalizado_em", inicioSemanaISO),
  ]);
  const ev = eventosSemana.data ?? [];
  const th = tentHoje.data ?? [];
  return {
    questoesHoje: th.length,
    acertosHoje: th.filter((t) => t.correta).length,
    revisoesHoje: ev.filter((e) => e.tipo === "revisao" && e.dia === hoje).length,
    flashcardsHoje: ev.filter((e) => e.tipo === "flashcard" && e.dia === hoje).length,
    minutosHoje: Math.floor((sessoesHoje.data ?? []).reduce((s, x) => s + x.segundos, 0) / 60),
    questoesSemana: tentSemana.count ?? 0,
    diasEstudadosSemana: new Set(ev.filter((e) => e.tipo === "dia_estudado").map((e) => e.dia)).size,
    simuladosSemana: simSemana.count ?? 0,
    revisoesSemana: ev.filter((e) => e.tipo === "revisao").length,
  };
}
