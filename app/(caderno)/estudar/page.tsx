import Link from "next/link";
import { notFound } from "next/navigation";
import { MiniTrilha } from "@/components/shell/mini-trilha";
import { Markdown } from "@/components/estudo/markdown";
import { Botao } from "@/components/ui/botao";
import { Vazio } from "@/components/ui/papel";
import { Carimbo } from "@/components/ui/selos";
import { getConcursoAtivo, getPerfil, getTrilhaTopico, statsPorTopico } from "@/lib/dados";
import { hojeBR } from "@/lib/datas";
import { iaConfigurada } from "@/lib/ia";
import { prioridades } from "@/lib/plano";
import { obterPlano } from "@/lib/plano-server";
import { requireUser } from "@/lib/supabase/server";
import { AcoesTopico, BotaoResumo, MarcarConcluido } from "./acoes";

export const metadata = { title: "Estudar" };
export const maxDuration = 300;

const ROTULO_TIPO = { teoria: "Teoria + resumo", questoes: "Questões", revisao: "Revisão", simulado: "Simulado" };

export default async function EstudarPage({ searchParams }: { searchParams: Promise<{ topico?: string }> }) {
  const { topico: topicoId } = await searchParams;
  const { supabase, user } = await requireUser();

  // ---------- hub de um tópico ----------
  if (topicoId) {
    const trilha = await getTrilhaTopico(supabase, topicoId);
    if (!trilha) notFound();
    const [{ porTopico }, { data: resumo }, { count: nQuestoes }, { count: nCards }, { data: mats }] = await Promise.all([
      statsPorTopico(supabase, user.id),
      supabase.from("resumos").select("conteudo, fontes, created_at").eq("topico_id", topicoId).maybeSingle(),
      supabase.from("questoes").select("*", { count: "exact", head: true }).eq("topico_id", topicoId).eq("denunciada", false),
      supabase.from("flashcards").select("*", { count: "exact", head: true }).eq("topico_id", topicoId),
      supabase.from("materiais").select("id, titulo, topico_id").eq("disciplina_id", trilha.disciplina.id).eq("status", "pronto"),
    ]);
    const st = porTopico.get(topicoId);
    const pct = st ? Math.round((100 * st.acertos) / st.tentativas) : null;
    const materiais = (mats ?? []).filter((m) => !m.topico_id || m.topico_id === topicoId);
    const fontes = (resumo?.fontes as { titulo?: string; pagina: number }[] | undefined) ?? [];

    return (
      <div className="space-y-6">
        <div className="esconder-no-foco">
          <MiniTrilha disciplina={trilha.disciplina.nome} topico={trilha.topico.nome} pct={pct} />
        </div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="text-3xl font-bold leading-tight">{trilha.topico.nome}</h1>
          {trilha.topico.concluido ? <Carimbo cor="musgo">Concluído</Carimbo> : <MarcarConcluido topicoId={topicoId} />}
        </div>
        <p className="font-mono text-xs text-tinta/60">
          {st ? `${st.tentativas} questões feitas · ${pct}% de acerto` : "nenhuma questão feita ainda"} · {nQuestoes ?? 0} no banco · {nCards ?? 0} flashcards ·{" "}
          {materiais.length} material(is)
        </p>

        <AcoesTopico topicoId={topicoId} disciplinaId={trilha.disciplina.id} nQuestoes={nQuestoes ?? 0} nCards={nCards ?? 0} temMaterial={materiais.length > 0} />

        <section className="border-t-2 border-dashed border-tinta/20 pt-6">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-titulo text-xl font-semibold">Resumo do tópico</h2>
            {materiais.length > 0 && iaConfigurada() && <BotaoResumo topicoId={topicoId} temResumo={Boolean(resumo)} />}
          </div>
          {resumo ? (
            <>
              <Markdown texto={resumo.conteudo} />
              {fontes.length > 0 && (
                <p className="mt-4 text-xs text-tinta/60">
                  Fontes: {fontes.map((f) => `${f.titulo ?? "material"}, pág. ${f.pagina}`).join("; ")}
                </p>
              )}
            </>
          ) : materiais.length ? (
            <p className="text-sm text-tinta/70">Gere um resumo a partir do seu material. Ele fica salvo aqui para reler antes das questões.</p>
          ) : (
            <Vazio titulo="Sem material para este tópico">
              Envie uma apostila e associe à disciplina <strong>{trilha.disciplina.nome}</strong>.{" "}
              <Link href={`/concurso/${trilha.disciplina.concurso_id}`} className="font-semibold text-terracota underline">Enviar material</Link>
            </Vazio>
          )}
        </section>
      </div>
    );
  }

  // ---------- visão geral: o que estudar hoje ----------
  const [concurso, perfil] = await Promise.all([getConcursoAtivo(supabase, user.id), getPerfil(supabase, user.id)]);
  if (!concurso) return <Vazio titulo="Cadastre um edital primeiro"><Link href="/meus-concursos" className="underline">Meus concursos</Link></Vazio>;
  const [{ porTopico }, plano] = await Promise.all([statsPorTopico(supabase, user.id), obterPlano(supabase, user.id, concurso, perfil)]);
  const hoje = hojeBR();
  const deHoje = plano.itens.filter((i) => i.dia === hoje);
  const recomendados = prioridades(concurso, porTopico).filter((p) => !p.concluido).slice(0, 6);

  return (
    <div className="space-y-8">
      <MiniTrilha disciplina={concurso.nome} topico="Estudar" />
      <section>
        <h1 className="text-3xl font-bold">Hoje no caderno</h1>
        <p className="text-sm text-tinta/70">Seu plano de hoje, ajustado pelo peso do edital e pelo seu desempenho.</p>
        {deHoje.length ? (
          <ol className="mt-4 space-y-2">
            {deHoje.map((it, k) => {
              const href =
                it.tipo === "revisao" ? "/revisao" : it.tipo === "simulado" ? "/simulado" : it.topico_id ? `/estudar?topico=${it.topico_id}` : "/questoes";
              return (
                <li key={k}>
                  <Link href={href} className="flex items-center gap-3 rounded-xl border-2 border-tinta/25 bg-creme px-4 py-3 hover:border-tinta">
                    <span className="w-14 shrink-0 font-mono text-sm font-semibold">{it.minutos} min</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{it.topico}</span>
                      <span className="block truncate text-xs text-tinta/60">
                        {it.disciplina} · {ROTULO_TIPO[it.tipo]} · {it.motivo}
                      </span>
                    </span>
                    <span className="text-sm font-semibold text-terracota">Começar</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="mt-3 text-sm">Nada planejado para hoje. <Link href="/plano" className="underline">Ver plano da semana</Link></p>
        )}
      </section>

      <section>
        <h2 className="font-titulo text-xl font-semibold">Próximos tópicos recomendados</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {recomendados.map((r) => (
            <li key={r.topico_id}>
              <Link href={`/estudar?topico=${r.topico_id}`} className="block rounded-xl border-2 border-dashed border-tinta/30 p-3 hover:border-tinta">
                <span className="block text-sm font-semibold">{r.topico}</span>
                <span className="block font-mono text-[11px] text-tinta/60">{r.disciplina} · {r.motivo}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-titulo text-xl font-semibold">Todo o edital</h2>
        <div className="mt-3 space-y-4">
          {concurso.disciplinas.map((d) => (
            <div key={d.id}>
              <p className="font-semibold">{d.nome}</p>
              <ul className="mt-1 flex flex-wrap gap-2">
                {d.topicos.map((t) => {
                  const s = porTopico.get(t.id);
                  return (
                    <li key={t.id}>
                      <Link href={`/estudar?topico=${t.id}`} className={`inline-block rounded-full border-2 px-3 py-1 text-xs ${t.concluido ? "border-musgo bg-musgo/10" : "border-tinta/25"}`}>
                        {t.nome}
                        {s ? <span className="ml-1 font-mono text-tinta/60">{Math.round((100 * s.acertos) / s.tentativas)}%</span> : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <Botao asChild variante="contorno">
        <Link href="/plano">Plano da semana</Link>
      </Botao>
    </div>
  );
}
