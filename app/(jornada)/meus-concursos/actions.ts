"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { APOSTILA_PAGINAS, APOSTILA_TITULO, EDITAL_EXEMPLO, FLASHCARDS_EXEMPLO, QUESTOES_EXEMPLO } from "@/lib/exemplo";
import { extrairPdf } from "@/lib/extracao";
import { ErroIA, extrairEdital, type EditalExtraido } from "@/lib/ia";
import { requireUser } from "@/lib/supabase/server";

const BANCAS_CONHECIDAS = ["CEBRASPE", "FGV", "FCC", "CESGRANRIO", "VUNESP"];

function normalizarBanca(b: string | null) {
  if (!b) return null;
  const up = b.toUpperCase();
  if (up.includes("CESPE") || up.includes("CEBRASPE")) return "CEBRASPE";
  if (up.includes("GETULIO") || up.includes("GETÚLIO")) return "FGV";
  if (up.includes("CARLOS CHAGAS")) return "FCC";
  return BANCAS_CONHECIDAS.find((x) => up.includes(x)) ?? b;
}

function dataValida(d: string | null) {
  return d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null;
}

async function desativarOutros(supabase: SupabaseClient, userId: string) {
  await supabase.from("concursos").update({ ativo: false }).eq("user_id", userId);
}

async function inserirEstrutura(supabase: SupabaseClient, userId: string, concursoId: string, disciplinas: EditalExtraido["disciplinas"]) {
  const { data: discs, error } = await supabase
    .from("disciplinas")
    .insert(
      disciplinas.map((d, i) => ({
        concurso_id: concursoId,
        user_id: userId,
        nome: d.nome,
        peso: d.peso ?? 1,
        num_questoes: d.num_questoes,
        ordem: i,
      })),
    )
    .select("id, ordem");
  if (error) throw new Error(error.message);
  const porOrdem = new Map(discs!.map((d) => [d.ordem, d.id]));
  const topicos = disciplinas.flatMap((d, i) =>
    d.topicos.map((t, j) => ({ disciplina_id: porOrdem.get(i), user_id: userId, nome: t, ordem: j })),
  );
  if (topicos.length) {
    const { error: e2 } = await supabase.from("topicos").insert(topicos);
    if (e2) throw new Error(e2.message);
  }
}

export async function criarConcursoDeEdital(entrada: { texto?: string; storagePath?: string; cargo?: string }): Promise<{ erro: string } | void> {
  const { supabase, user } = await requireUser();
  let texto = entrada.texto?.trim() ?? "";
  let pdfBase64: string | undefined;

  if (entrada.storagePath) {
    if (!entrada.storagePath.startsWith(user.id + "/")) return { erro: "Arquivo inválido." };
    const { data, error } = await supabase.storage.from("materiais").download(entrada.storagePath);
    if (error || !data) return { erro: "Não consegui ler o PDF enviado." };
    const buffer = await data.arrayBuffer();
    try {
      const paginas = await extrairPdf(buffer);
      texto = paginas.map((p) => p.texto).join("\n\n");
    } catch {
      texto = "";
    }
    // PDF escaneado (sem texto): manda o próprio PDF para a IA ler
    if (texto.length < 500) pdfBase64 = Buffer.from(buffer).toString("base64");
  }

  if (!pdfBase64 && texto.length < 200) return { erro: "O texto do edital está muito curto. Cole o edital completo ou envie o PDF." };

  let extraido: EditalExtraido;
  try {
    extraido = await extrairEdital({ texto, pdfBase64, cargoAlvo: entrada.cargo || null });
  } catch (e) {
    return { erro: e instanceof ErroIA ? e.message : "Falha ao extrair o edital." };
  }
  if (!extraido.disciplinas.length) return { erro: "Não encontrei disciplinas no edital. Confira se o conteúdo programático está no arquivo." };

  await desativarOutros(supabase, user.id);
  const { data: concurso, error } = await supabase
    .from("concursos")
    .insert({
      user_id: user.id,
      nome: extraido.nome,
      orgao: extraido.orgao,
      cargo: extraido.cargo,
      banca: normalizarBanca(extraido.banca),
      data_prova: dataValida(extraido.data_prova),
      salario: extraido.salario,
      vagas: extraido.vagas,
      edital_texto: texto.slice(0, 200_000) || null,
      edital_path: entrada.storagePath ?? null,
      ativo: true,
    })
    .select("id")
    .single();
  if (error || !concurso) return { erro: error?.message ?? "Erro ao salvar o concurso." };
  await inserirEstrutura(supabase, user.id, concurso.id, extraido.disciplinas);
  revalidatePath("/", "layout");
  redirect(`/concurso/${concurso.id}?revisar=1`);
}

/** Cria o concurso fictício completo (edital + apostila + questões + flashcards) para testar sem IA. */
export async function criarConcursoExemplo() {
  const { supabase, user } = await requireUser();
  await desativarOutros(supabase, user.id);
  const { data: concurso, error } = await supabase
    .from("concursos")
    .insert({
      user_id: user.id,
      nome: "Prefeitura de Vila Serena 2027 – Assistente Administrativo (exemplo)",
      orgao: "Prefeitura Municipal de Vila Serena",
      cargo: "Assistente Administrativo",
      banca: "FGV",
      data_prova: "2027-04-18",
      salario: "R$ 3.250,00",
      vagas: "40",
      edital_texto: EDITAL_EXEMPLO,
      ativo: true,
    })
    .select("id")
    .single();
  if (error || !concurso) throw new Error(error?.message);

  await inserirEstrutura(supabase, user.id, concurso.id, [
    {
      nome: "Língua Portuguesa",
      peso: 2,
      num_questoes: 15,
      topicos: [
        "Compreensão e interpretação de textos",
        "Ortografia oficial e acentuação gráfica",
        "Classes de palavras",
        "Concordância verbal e nominal",
        "Regência verbal e nominal; emprego do sinal indicativo de crase",
        "Pontuação",
      ],
    },
    {
      nome: "Noções de Direito Administrativo",
      peso: 2,
      num_questoes: 10,
      topicos: [
        "Princípios da Administração Pública",
        "Atos administrativos: conceito, atributos e elementos",
        "Poderes administrativos",
        "Agentes públicos",
        "Licitações e contratos (Lei nº 14.133/2021)",
      ],
    },
    {
      nome: "Raciocínio Lógico-Matemático",
      peso: 1,
      num_questoes: 10,
      topicos: ["Proposições e conectivos lógicos", "Tabela-verdade", "Equivalências lógicas e negação", "Porcentagem", "Princípios de contagem"],
    },
    {
      nome: "Noções de Informática",
      peso: 1,
      num_questoes: 5,
      topicos: ["Windows: arquivos e pastas", "Editores de texto e planilhas", "Internet, e-mail e segurança da informação"],
    },
  ]);

  const { data: discs } = await supabase.from("disciplinas").select("id, nome, topicos(id, nome)").eq("concurso_id", concurso.id);
  const portugues = discs!.find((d) => d.nome === "Língua Portuguesa")!;
  const topicoId = (nome: string) => (portugues.topicos as { id: string; nome: string }[]).find((t) => t.nome === nome)?.id ?? null;

  const paginas = APOSTILA_PAGINAS.map((texto, i) => ({ pagina: i + 1, texto }));
  const { data: material } = await supabase
    .from("materiais")
    .insert({
      user_id: user.id,
      concurso_id: concurso.id,
      disciplina_id: portugues.id,
      titulo: APOSTILA_TITULO,
      tipo: "texto",
      paginas,
      total_caracteres: paginas.reduce((s, p) => s + p.texto.length, 0),
    })
    .select("id")
    .single();

  await supabase.from("questoes").insert(
    QUESTOES_EXEMPLO.map((q) => ({
      user_id: user.id,
      concurso_id: concurso.id,
      disciplina_id: portugues.id,
      topico_id: topicoId(q.topico),
      material_id: material?.id,
      banca: "FGV",
      dificuldade: q.dificuldade,
      enunciado: q.enunciado,
      alternativas: q.alternativas.map((texto, i) => ({ letra: "ABCDE"[i], texto })),
      gabarito: q.gabarito,
      explicacao: q.explicacao,
      explicacoes_alternativas: Object.fromEntries(q.porAlternativa.map((e, i) => ["ABCDE"[i], e])),
      fonte_pagina: q.pagina,
      fonte_trecho: q.trecho,
    })),
  );

  await supabase.from("flashcards").insert(
    FLASHCARDS_EXEMPLO.map((f) => ({
      user_id: user.id,
      disciplina_id: portugues.id,
      topico_id: topicoId(f.topico),
      material_id: material?.id,
      frente: f.frente,
      verso: f.verso,
      fonte_pagina: f.pagina,
    })),
  );

  revalidatePath("/", "layout");
  redirect(`/concurso/${concurso.id}?exemplo=1`);
}

export async function salvarDadosConcurso(
  id: string,
  dados: { nome: string; orgao: string; cargo: string; banca: string; data_prova: string; salario: string; vagas: string },
) {
  const { supabase } = await requireUser();
  await supabase
    .from("concursos")
    .update({
      nome: dados.nome || "Meu concurso",
      orgao: dados.orgao || null,
      cargo: dados.cargo || null,
      banca: dados.banca || null,
      data_prova: dataValida(dados.data_prova),
      salario: dados.salario || null,
      vagas: dados.vagas || null,
    })
    .eq("id", id);
  revalidatePath(`/concurso/${id}`);
}

export type DisciplinaEdicao = {
  id?: string;
  nome: string;
  peso: number;
  num_questoes: number | null;
  topicos: { id?: string; nome: string; concluido: boolean }[];
};

export async function salvarEstrutura(concursoId: string, disciplinas: DisciplinaEdicao[]): Promise<{ erro?: string }> {
  const { supabase, user } = await requireUser();
  const { data: atuais } = await supabase.from("disciplinas").select("id, topicos(id)").eq("concurso_id", concursoId);
  const idsDiscManter = new Set(disciplinas.map((d) => d.id).filter(Boolean));
  const idsTopManter = new Set(disciplinas.flatMap((d) => d.topicos.map((t) => t.id)).filter(Boolean));

  const discRemover = (atuais ?? []).filter((d) => !idsDiscManter.has(d.id)).map((d) => d.id);
  const topRemover = (atuais ?? []).flatMap((d) => (d.topicos as { id: string }[]).map((t) => t.id)).filter((id) => !idsTopManter.has(id));
  if (discRemover.length) await supabase.from("disciplinas").delete().in("id", discRemover);
  if (topRemover.length) await supabase.from("topicos").delete().in("id", topRemover);

  for (const [i, d] of disciplinas.entries()) {
    if (!d.nome.trim()) continue;
    let discId = d.id;
    const linha = { nome: d.nome.trim(), peso: d.peso || 1, num_questoes: d.num_questoes, ordem: i };
    if (discId) {
      await supabase.from("disciplinas").update(linha).eq("id", discId);
    } else {
      const { data, error } = await supabase.from("disciplinas").insert({ ...linha, concurso_id: concursoId, user_id: user.id }).select("id").single();
      if (error) return { erro: error.message };
      discId = data.id;
    }
    for (const [j, t] of d.topicos.entries()) {
      if (!t.nome.trim()) continue;
      const lt = { nome: t.nome.trim(), ordem: j, concluido: t.concluido, disciplina_id: discId };
      if (t.id) await supabase.from("topicos").update(lt).eq("id", t.id);
      else await supabase.from("topicos").insert({ ...lt, user_id: user.id });
    }
  }
  revalidatePath("/", "layout");
  return {};
}

export async function alternarTopico(topicoId: string, concluido: boolean) {
  const { supabase } = await requireUser();
  await supabase.from("topicos").update({ concluido, concluido_em: concluido ? new Date().toISOString() : null }).eq("id", topicoId);
  revalidatePath("/", "layout");
}

export async function ativarConcurso(id: string) {
  const { supabase, user } = await requireUser();
  await desativarOutros(supabase, user.id);
  await supabase.from("concursos").update({ ativo: true }).eq("id", id);
  revalidatePath("/", "layout");
}

export async function excluirConcurso(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("concursos").delete().eq("id", id);
  revalidatePath("/", "layout");
  redirect("/meus-concursos");
}
