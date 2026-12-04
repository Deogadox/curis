import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { hojeBR } from "./datas";
import type { Concurso, Disciplina, Profile, Topico } from "./tipos";
import type { TerritorioMapa } from "@/components/mapa/mapa-jornada";

export type ConcursoCompleto = Concurso & { disciplinas: (Disciplina & { topicos: Topico[] })[] };

export async function getPerfil(supabase: SupabaseClient, userId: string): Promise<Profile> {
  const { data } = await supabase.from("profiles").select("*").eq("id", userId).single();
  return data as Profile;
}

export async function getConcursos(supabase: SupabaseClient, userId: string) {
  const { data } = await supabase.from("concursos").select("*").eq("user_id", userId).order("created_at", { ascending: false });
  return (data ?? []) as Concurso[];
}

export async function getConcursoCompleto(supabase: SupabaseClient, concursoId: string): Promise<ConcursoCompleto | null> {
  const { data } = await supabase
    .from("concursos")
    .select("*, disciplinas(*, topicos(*))")
    .eq("id", concursoId)
    .order("ordem", { referencedTable: "disciplinas" })
    .single();
  if (!data) return null;
  const c = data as ConcursoCompleto;
  c.disciplinas.forEach((d) => d.topicos.sort((a, b) => a.ordem - b.ordem));
  return c;
}

/** Concurso ativo: o mais recente marcado como ativo. */
export async function getConcursoAtivo(supabase: SupabaseClient, userId: string) {
  const { data } = await supabase
    .from("concursos")
    .select("id")
    .eq("user_id", userId)
    .eq("ativo", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  return getConcursoCompleto(supabase, data.id);
}

export type StatTopico = { tentativas: number; acertos: number };

export async function statsPorTopico(supabase: SupabaseClient, userId: string) {
  const { data } = await supabase
    .from("tentativas_questoes")
    .select("topico_id, disciplina_id, correta")
    .eq("user_id", userId)
    .limit(20000);
  const porTopico = new Map<string, StatTopico>();
  const porDisciplina = new Map<string, StatTopico>();
  for (const t of data ?? []) {
    for (const [mapa, chave] of [[porTopico, t.topico_id], [porDisciplina, t.disciplina_id]] as const) {
      if (!chave) continue;
      const s = mapa.get(chave) ?? { tentativas: 0, acertos: 0 };
      s.tentativas++;
      if (t.correta) s.acertos++;
      mapa.set(chave, s);
    }
  }
  return { porTopico, porDisciplina };
}

export async function revisoesPorTopico(supabase: SupabaseClient, userId: string) {
  const { data } = await supabase
    .from("revisoes")
    .select("topico_id, proxima_em")
    .eq("user_id", userId)
    .eq("ativa", true)
    .order("proxima_em");
  const mapa = new Map<string, string>();
  for (const r of data ?? []) if (r.topico_id && !mapa.has(r.topico_id)) mapa.set(r.topico_id, r.proxima_em);
  return mapa;
}

export async function contarRevisoesHoje(supabase: SupabaseClient, userId: string) {
  const { count } = await supabase
    .from("revisoes")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("ativa", true)
    .lte("proxima_em", hojeBR());
  return count ?? 0;
}

export function montarTerritorios(
  concurso: ConcursoCompleto,
  stats: Map<string, StatTopico>,
  revisoes: Map<string, string>,
): TerritorioMapa[] {
  const hoje = hojeBR();
  return concurso.disciplinas.map((d) => ({
    id: d.id,
    nome: d.nome,
    peso: Number(d.peso),
    paradas: d.topicos.map((t) => {
      const s = stats.get(t.id) ?? { tentativas: 0, acertos: 0 };
      const prox = revisoes.get(t.id) ?? null;
      return {
        id: t.id,
        nome: t.nome,
        concluido: t.concluido,
        tentativas: s.tentativas,
        acertos: s.acertos,
        proximaRevisao: prox,
        revisaoVencida: Boolean(prox && prox <= hoje),
      };
    }),
  }));
}

/** Localiza tópico + disciplina + concurso para a mini-trilha. */
export async function getTrilhaTopico(supabase: SupabaseClient, topicoId: string) {
  const { data } = await supabase
    .from("topicos")
    .select("id, nome, concluido, disciplina_id, disciplinas(id, nome, concurso_id)")
    .eq("id", topicoId)
    .single();
  if (!data) return null;
  const disc = (Array.isArray(data.disciplinas) ? data.disciplinas[0] : data.disciplinas) as { id: string; nome: string; concurso_id: string };
  return { topico: { id: data.id, nome: data.nome, concluido: data.concluido }, disciplina: disc };
}
