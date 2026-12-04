"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { hojeBR } from "@/lib/datas";
import { montarContexto } from "@/lib/extracao";
import { XP, MOEDAS } from "@/lib/gamificacao";
import { registrarAtividade, type EventoXP, type ResultadoAtividade } from "@/lib/gamificacao-server";
import { ErroIA, gerarFlashcards, gerarQuestoes, gerarResumo } from "@/lib/ia";
import { proximaRevisao } from "@/lib/revisao";
import { requireUser } from "@/lib/supabase/server";
import type { Banca, Dificuldade, PaginaMaterial } from "@/lib/tipos";

type MaterialFonte = { id: string; titulo: string; paginas: PaginaMaterial[] };

/** Materiais que servem de fonte: o escolhido, ou os associados ao tópico/disciplina. */
async function carregarMateriais(supabase: SupabaseClient, f: { materialId?: string | null; disciplinaId?: string | null; topicoId?: string | null }) {
  let q = supabase.from("materiais").select("id, titulo, paginas, topico_id, disciplina_id").eq("status", "pronto");
  if (f.materialId) q = q.eq("id", f.materialId);
  else if (f.disciplinaId) q = q.eq("disciplina_id", f.disciplinaId);
  else return [];
  const { data } = await q;
  let lista = (data ?? []) as (MaterialFonte & { topico_id: string | null })[];
  if (!f.materialId && f.topicoId) {
    // do tópico + os gerais da disciplina (sem tópico específico)
    const doTopico = lista.filter((m) => m.topico_id === f.topicoId || !m.topico_id);
    if (doTopico.length) lista = doTopico;
  }
  return lista.filter((m) => m.paginas?.length);
}

async function nomes(supabase: SupabaseClient, disciplinaId: string | null, topicoId: string | null) {
  const [d, t] = await Promise.all([
    disciplinaId ? supabase.from("disciplinas").select("nome, concurso_id").eq("id", disciplinaId).single() : Promise.resolve({ data: null }),
    topicoId ? supabase.from("topicos").select("nome").eq("id", topicoId).single() : Promise.resolve({ data: null }),
  ]);
  return { disciplina: d.data?.nome ?? "", concursoId: d.data?.concurso_id ?? null, topico: t.data?.nome ?? null };
}

// ------------------------------------------------------------- QUESTÕES

export async function gerarQuestoesAction(p: {
  disciplinaId: string;
  topicoId: string | null;
  materialId: string | null;
  banca: Banca;
  dificuldade: Dificuldade | "misto";
  quantidade: number;
}): Promise<{ erro?: string; aviso?: string | null; geradas?: number; ids?: string[] }> {
  const { supabase, user } = await requireUser();
  if (!p.disciplinaId) return { erro: "Escolha a disciplina." };
  const quantidade = Math.min(30, Math.max(1, Math.round(p.quantidade)));
  const materiais = await carregarMateriais(supabase, p);
  if (!materiais.length)
    return { erro: "Não há material com texto associado a esta disciplina/tópico. Envie uma apostila na página do concurso e associe à disciplina." };

  const n = await nomes(supabase, p.disciplinaId, p.topicoId);
  const { data: concurso } = n.concursoId
    ? await supabase.from("concursos").select("nome, banca, cargo").eq("id", n.concursoId).single()
    : { data: null };
  const edital = `Concurso: ${concurso?.nome ?? ""}\nCargo: ${concurso?.cargo ?? ""}\nDisciplina: ${n.disciplina}\nTópico: ${n.topico ?? "(todos)"}`;
  const contexto = montarContexto(materiais, `${n.disciplina} ${n.topico ?? ""}`);

  let r;
  try {
    r = await gerarQuestoes({ contexto, edital, disciplina: n.disciplina, topico: n.topico, banca: p.banca, dificuldade: p.dificuldade, quantidade });
  } catch (e) {
    return { erro: e instanceof ErroIA ? e.message : "Falha ao gerar questões." };
  }

  const idsMateriais = new Set(materiais.map((m) => m.id));
  const linhas = r.questoes
    .map((q) => {
      const alternativas =
        p.banca === "CEBRASPE"
          ? [
              { letra: "C", texto: "Certo" },
              { letra: "E", texto: "Errado" },
            ]
          : q.alternativas.map((a, i) => ({ letra: "ABCDE"[i] ?? a.letra, texto: a.texto.replace(/^\(?[A-E][).]\s*/, "") }));
      const gabarito = q.gabarito.trim().toUpperCase().slice(0, 1);
      if (!alternativas.some((a) => a.letra === gabarito)) return null;
      return {
        user_id: user.id,
        concurso_id: n.concursoId,
        disciplina_id: p.disciplinaId,
        topico_id: p.topicoId,
        material_id: idsMateriais.has(q.fonte_material_id) ? q.fonte_material_id : materiais[0].id,
        banca: p.banca,
        dificuldade: q.dificuldade,
        enunciado: q.enunciado,
        alternativas,
        gabarito,
        explicacao: q.explicacao,
        explicacoes_alternativas: Object.fromEntries(q.explicacoes_alternativas.map((x) => [x.letra.trim().toUpperCase().slice(0, 1), x.explicacao])),
        fonte_pagina: Number.isFinite(q.fonte_pagina) ? Math.round(q.fonte_pagina) : null,
        fonte_trecho: q.fonte_trecho.slice(0, 600),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  if (!linhas.length) return { erro: r.aviso ?? "O material não teve conteúdo suficiente para gerar questões sobre esse tópico." };
  const { data, error } = await supabase.from("questoes").insert(linhas).select("id");
  if (error) return { erro: error.message };
  revalidatePath("/questoes");
  return { geradas: linhas.length, aviso: r.aviso, ids: (data ?? []).map((d) => d.id) };
}

export type RespostaQuestao = {
  correta: boolean;
  gabarito: string;
  atividade: ResultadoAtividade;
  topicoConcluido: boolean;
};

export async function responderQuestao(p: { questaoId: string; resposta: string; tempoSeg: number; origem: "estudo" | "revisao" }): Promise<RespostaQuestao> {
  const { supabase, user } = await requireUser();
  const { data: q } = await supabase.from("questoes").select("id, gabarito, topico_id, disciplina_id").eq("id", p.questaoId).single();
  if (!q) throw new Error("Questão não encontrada");
  const correta = p.resposta === q.gabarito;

  await supabase.from("tentativas_questoes").insert({
    user_id: user.id,
    questao_id: q.id,
    topico_id: q.topico_id,
    disciplina_id: q.disciplina_id,
    resposta: p.resposta,
    correta,
    tempo_seg: Math.min(3600, Math.max(0, Math.round(p.tempoSeg))),
  });

  const eventos: EventoXP[] = [
    correta
      ? { tipo: "questao_certa", xp: XP.questao_certa, moedas: MOEDAS.questao_certa, referencia: q.id }
      : { tipo: "questao_errada", xp: XP.questao_errada, referencia: q.id },
  ];

  // revisão espaçada: errou -> volta amanhã; acertou na revisão -> sobe na escada
  const { data: rev } = await supabase.from("revisoes").select("id, etapa, facilidade, ativa").eq("user_id", user.id).eq("item_tipo", "questao").eq("item_id", q.id).maybeSingle();
  if (!correta) {
    const prox = proximaRevisao(null, 1);
    await supabase.from("revisoes").upsert(
      { user_id: user.id, item_tipo: "questao", item_id: q.id, topico_id: q.topico_id, etapa: 0, facilidade: rev ? Math.max(1.3, Number(rev.facilidade) - 0.2) : 2.3, proxima_em: prox.proxima_em, ultima_em: new Date().toISOString(), ativa: true },
      { onConflict: "user_id,item_tipo,item_id" },
    );
  } else if (rev?.ativa && p.origem === "revisao") {
    const prox = proximaRevisao({ etapa: rev.etapa, facilidade: Number(rev.facilidade) }, 4);
    await supabase.from("revisoes").update({ etapa: prox.etapa, facilidade: prox.facilidade, proxima_em: prox.proxima_em, ultima_em: new Date().toISOString(), ativa: prox.etapa < 6 }).eq("id", rev.id);
  }
  if (p.origem === "revisao") eventos.push({ tipo: "revisao", xp: XP.revisao, referencia: q.id });

  // tópico concluído automaticamente: 5+ questões e 70%+ de acerto
  let topicoConcluido = false;
  if (q.topico_id) {
    const { data: tent } = await supabase.from("tentativas_questoes").select("correta").eq("user_id", user.id).eq("topico_id", q.topico_id);
    const t = tent ?? [];
    if (t.length >= 5 && t.filter((x) => x.correta).length / t.length >= 0.7) {
      const { data: top } = await supabase.from("topicos").update({ concluido: true, concluido_em: new Date().toISOString() }).eq("id", q.topico_id).eq("concluido", false).select("id");
      topicoConcluido = Boolean(top?.length);
    }
  }

  const atividade = await registrarAtividade(supabase, user.id, eventos);
  return { correta, gabarito: q.gabarito, atividade, topicoConcluido };
}

export async function favoritarQuestao(id: string, favorita: boolean) {
  const { supabase } = await requireUser();
  await supabase.from("questoes").update({ favorita }).eq("id", id);
}

export async function denunciarQuestao(id: string, motivo: string) {
  const { supabase } = await requireUser();
  await supabase.from("questoes").update({ denunciada: true, denuncia_motivo: motivo.slice(0, 1000) || "Erro na questão" }).eq("id", id);
  revalidatePath("/questoes");
}

export async function editarQuestao(
  id: string,
  dados: { enunciado: string; alternativas: { letra: string; texto: string }[]; gabarito: string; explicacao: string; dificuldade: Dificuldade },
) {
  const { supabase } = await requireUser();
  await supabase
    .from("questoes")
    .update({ ...dados, editada: true, denunciada: false, denuncia_motivo: null })
    .eq("id", id);
  revalidatePath("/questoes");
}

export async function excluirQuestao(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("questoes").delete().eq("id", id);
  revalidatePath("/questoes");
}

// ------------------------------------------------------------- FLASHCARDS

export async function gerarFlashcardsAction(p: { disciplinaId: string; topicoId: string | null; quantidade: number }): Promise<{ erro?: string; geradas?: number; aviso?: string | null }> {
  const { supabase, user } = await requireUser();
  const materiais = await carregarMateriais(supabase, { disciplinaId: p.disciplinaId, topicoId: p.topicoId });
  if (!materiais.length) return { erro: "Não há material com texto associado a esta disciplina/tópico." };
  const n = await nomes(supabase, p.disciplinaId, p.topicoId);
  let r;
  try {
    r = await gerarFlashcards({ contexto: montarContexto(materiais, `${n.disciplina} ${n.topico ?? ""}`), disciplina: n.disciplina, topico: n.topico, quantidade: Math.min(40, Math.max(1, p.quantidade)) });
  } catch (e) {
    return { erro: e instanceof ErroIA ? e.message : "Falha ao gerar flashcards." };
  }
  const ids = new Set(materiais.map((m) => m.id));
  if (!r.flashcards.length) return { erro: r.aviso ?? "O material não teve conteúdo suficiente." };
  await supabase.from("flashcards").insert(
    r.flashcards.map((f) => ({
      user_id: user.id,
      disciplina_id: p.disciplinaId,
      topico_id: p.topicoId,
      material_id: ids.has(f.fonte_material_id) ? f.fonte_material_id : materiais[0].id,
      frente: f.frente,
      verso: f.verso,
      fonte_pagina: Math.round(f.fonte_pagina) || null,
    })),
  );
  revalidatePath("/flashcards");
  return { geradas: r.flashcards.length, aviso: r.aviso };
}

/** qualidade: 1 = errei, 3 = difícil, 4 = bom, 5 = fácil */
export async function avaliarFlashcard(p: { flashcardId: string; qualidade: number; eraRevisao: boolean }) {
  const { supabase, user } = await requireUser();
  const { data: f } = await supabase.from("flashcards").select("id, topico_id").eq("id", p.flashcardId).single();
  if (!f) throw new Error("Flashcard não encontrado");
  const { data: rev } = await supabase.from("revisoes").select("etapa, facilidade").eq("user_id", user.id).eq("item_tipo", "flashcard").eq("item_id", f.id).maybeSingle();
  const prox = proximaRevisao(rev ? { etapa: rev.etapa, facilidade: Number(rev.facilidade) } : null, p.qualidade);
  await supabase.from("revisoes").upsert(
    { user_id: user.id, item_tipo: "flashcard", item_id: f.id, topico_id: f.topico_id, etapa: prox.etapa, facilidade: prox.facilidade, proxima_em: prox.proxima_em, ultima_em: new Date().toISOString(), ativa: true },
    { onConflict: "user_id,item_tipo,item_id" },
  );
  const eventos: EventoXP[] = [{ tipo: "flashcard", xp: XP.flashcard, referencia: f.id }];
  if (p.eraRevisao) eventos.push({ tipo: "revisao", xp: XP.revisao, referencia: f.id });
  const atividade = await registrarAtividade(supabase, user.id, eventos);
  return { proxima: prox.proxima_em, dias: prox.dias, atividade };
}

export async function excluirFlashcard(id: string) {
  const { supabase, user } = await requireUser();
  await supabase.from("flashcards").delete().eq("id", id);
  await supabase.from("revisoes").delete().eq("user_id", user.id).eq("item_tipo", "flashcard").eq("item_id", id);
  revalidatePath("/flashcards");
}

// ------------------------------------------------------------- RESUMO

export async function gerarResumoAction(topicoId: string): Promise<{ erro?: string }> {
  const { supabase, user } = await requireUser();
  const { data: t } = await supabase.from("topicos").select("id, nome, disciplina_id").eq("id", topicoId).single();
  if (!t) return { erro: "Tópico não encontrado." };
  const materiais = await carregarMateriais(supabase, { disciplinaId: t.disciplina_id, topicoId });
  if (!materiais.length) return { erro: "Não há material associado a esta disciplina para resumir." };
  const n = await nomes(supabase, t.disciplina_id, topicoId);
  try {
    const r = await gerarResumo({ contexto: montarContexto(materiais, `${n.disciplina} ${t.nome}`), disciplina: n.disciplina, topico: t.nome });
    const titulos = new Map(materiais.map((m) => [m.id, m.titulo]));
    const conteudo = r.aviso ? `${r.conteudo}\n\n> ${r.aviso}` : r.conteudo;
    await supabase.from("resumos").delete().eq("topico_id", topicoId);
    await supabase.from("resumos").insert({
      user_id: user.id,
      topico_id: topicoId,
      conteudo,
      fontes: r.fontes.filter((f) => titulos.has(f.material_id)).map((f) => ({ ...f, titulo: titulos.get(f.material_id) })),
    });
  } catch (e) {
    return { erro: e instanceof ErroIA ? e.message : "Falha ao gerar o resumo." };
  }
  revalidatePath("/estudar");
  return {};
}

// ------------------------------------------------------------- TEMPO

export async function registrarTempo(segundos: number, topicoId: string | null, atividade: string) {
  if (segundos < 5) return;
  const { supabase, user } = await requireUser();
  await supabase.from("sessoes_estudo").insert({
    user_id: user.id,
    topico_id: topicoId,
    atividade,
    segundos: Math.min(3600, Math.round(segundos)),
    dia: hojeBR(),
  });
}
