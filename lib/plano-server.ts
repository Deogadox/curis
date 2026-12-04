import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { contarRevisoesHoje, statsPorTopico, type ConcursoCompleto } from "./dados";
import { hojeBR, inicioSemana } from "./datas";
import { gerarPlanoSemanal, type ItemPlano } from "./plano";
import type { Profile } from "./tipos";

/**
 * Busca o plano da semana. Reajusta automaticamente quando: não existe, foi gerado
 * há mais de 2 dias, ou o usuário respondeu 15+ questões desde a última geração.
 */
export async function obterPlano(supabase: SupabaseClient, userId: string, concurso: ConcursoCompleto, perfil: Profile, forcar = false) {
  const semana = inicioSemana(hojeBR());
  const { data: atual } = await supabase
    .from("planos_estudo")
    .select("itens, gerado_em")
    .eq("user_id", userId)
    .eq("concurso_id", concurso.id)
    .eq("semana_inicio", semana)
    .maybeSingle();

  let precisa = forcar || !atual;
  if (atual && !precisa) {
    const idadeH = (Date.now() - new Date(atual.gerado_em).getTime()) / 3600000;
    if (idadeH > 48) precisa = true;
    else {
      const { count } = await supabase
        .from("tentativas_questoes")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .gte("created_at", atual.gerado_em);
      if ((count ?? 0) >= 15) precisa = true;
    }
  }
  if (!precisa && atual) return { itens: atual.itens as ItemPlano[], geradoEm: atual.gerado_em as string, reajustado: false };

  const [{ porTopico }, revisoes] = await Promise.all([statsPorTopico(supabase, userId), contarRevisoesHoje(supabase, userId)]);
  const plano = gerarPlanoSemanal({
    concurso,
    stats: porTopico,
    horasDia: Number(perfil.horas_dia),
    dataProva: concurso.data_prova ?? perfil.data_prova,
    revisoesPendentes: revisoes,
  });
  const geradoEm = new Date().toISOString();
  // mantém o que já passou da semana e substitui de hoje em diante
  const hoje = hojeBR();
  const passados = ((atual?.itens as ItemPlano[] | undefined) ?? []).filter((i) => i.dia < hoje);
  const itens = [...passados, ...plano.itens];
  await supabase
    .from("planos_estudo")
    .upsert({ user_id: userId, concurso_id: concurso.id, semana_inicio: semana, itens, gerado_em: geradoEm }, { onConflict: "user_id,concurso_id,semana_inicio" });
  return { itens, geradoEm, reajustado: Boolean(atual) };
}
