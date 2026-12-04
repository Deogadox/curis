"use server";

import { revalidatePath } from "next/cache";
import { ehYoutube, extrairArquivo, extrairLink, paginar, tituloYoutube } from "@/lib/extracao";
import { registrarAtividade } from "@/lib/gamificacao-server";
import { requireUser } from "@/lib/supabase/server";
import type { PaginaMaterial } from "@/lib/tipos";

type Associacao = { concursoId: string; disciplinaId: string | null; topicoId: string | null };

async function salvar(
  a: Associacao,
  dados: { titulo: string; tipo: string; url?: string | null; storage_path?: string | null; paginas: PaginaMaterial[]; erro?: string | null },
) {
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("materiais").insert({
    user_id: user.id,
    concurso_id: a.concursoId,
    disciplina_id: a.disciplinaId || null,
    topico_id: a.topicoId || null,
    titulo: dados.titulo.slice(0, 200),
    tipo: dados.tipo,
    url: dados.url ?? null,
    storage_path: dados.storage_path ?? null,
    paginas: dados.paginas,
    total_caracteres: dados.paginas.reduce((s, p) => s + p.texto.length, 0),
    status: dados.erro ? "erro" : "pronto",
    erro: dados.erro ?? null,
  });
  if (error) return { erro: error.message };
  // conquista "Bibliotecário" é verificada aqui (sem XP extra pelo envio)
  await registrarAtividade(supabase, user.id, []).catch(() => null);
  revalidatePath(`/concurso/${a.concursoId}`);
  return {};
}

export async function processarArquivo(a: Associacao & { storagePath: string; nome: string }): Promise<{ erro?: string; aviso?: string }> {
  const { supabase, user } = await requireUser();
  if (!a.storagePath.startsWith(user.id + "/")) return { erro: "Arquivo inválido." };
  const { data, error } = await supabase.storage.from("materiais").download(a.storagePath);
  if (error || !data) return { erro: "Não consegui ler o arquivo enviado." };
  try {
    const { tipo, paginas } = await extrairArquivo(a.nome, await data.arrayBuffer());
    const titulo = a.nome.replace(/\.[^.]+$/, "");
    if (!paginas.length) {
      await salvar(a, { titulo, tipo, storage_path: a.storagePath, paginas, erro: "Nenhum texto encontrado (arquivo escaneado?)." });
      return { aviso: "O arquivo foi salvo, mas não tem texto selecionável (parece escaneado). Cole o conteúdo como texto para usá-lo na geração." };
    }
    return salvar(a, { titulo, tipo, storage_path: a.storagePath, paginas });
  } catch (e) {
    return { erro: e instanceof Error ? e.message : "Falha ao extrair o texto." };
  }
}

export async function adicionarLink(a: Associacao & { url: string; transcricao?: string }): Promise<{ erro?: string; aviso?: string }> {
  let url: URL;
  try {
    url = new URL(a.url);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error();
  } catch {
    return { erro: "Link inválido." };
  }
  if (ehYoutube(url.href)) {
    const titulo = (await tituloYoutube(url.href)) ?? "Vídeo do YouTube";
    const paginas = a.transcricao?.trim() ? paginar(a.transcricao) : [];
    const r = await salvar(a, { titulo, tipo: "youtube", url: url.href, paginas });
    if (r.erro) return r;
    return paginas.length ? {} : { aviso: "Vídeo salvo. Para gerar questões dele, cole a transcrição (no YouTube: ⋯ > Mostrar transcrição)." };
  }
  try {
    const { titulo, paginas } = await extrairLink(url.href);
    if (!paginas.length) return { erro: "Não encontrei texto nesse link." };
    return salvar(a, { titulo, tipo: "link", url: url.href, paginas });
  } catch (e) {
    return { erro: e instanceof Error ? e.message : "Falha ao abrir o link." };
  }
}

export async function adicionarTexto(a: Associacao & { titulo: string; texto: string }): Promise<{ erro?: string }> {
  const paginas = paginar(a.texto);
  if (!paginas.length) return { erro: "O texto está vazio." };
  return salvar(a, { titulo: a.titulo || "Anotações", tipo: "texto", paginas });
}

export async function atualizarAssociacao(materialId: string, disciplinaId: string | null, topicoId: string | null) {
  const { supabase } = await requireUser();
  const { data } = await supabase
    .from("materiais")
    .update({ disciplina_id: disciplinaId || null, topico_id: topicoId || null })
    .eq("id", materialId)
    .select("concurso_id")
    .single();
  if (data) revalidatePath(`/concurso/${data.concurso_id}`);
}

export async function complementarTexto(materialId: string, texto: string) {
  const { supabase } = await requireUser();
  const paginas = paginar(texto);
  const { data } = await supabase
    .from("materiais")
    .update({ paginas, total_caracteres: texto.length, status: "pronto", erro: null })
    .eq("id", materialId)
    .select("concurso_id")
    .single();
  if (data) revalidatePath(`/concurso/${data.concurso_id}`);
}

export async function excluirMaterial(materialId: string) {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("materiais").delete().eq("id", materialId).select("concurso_id, storage_path").single();
  if (data?.storage_path) await supabase.storage.from("materiais").remove([data.storage_path]);
  if (data) revalidatePath(`/concurso/${data.concurso_id}`);
}
