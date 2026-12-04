import Link from "next/link";
import { MapaJornada } from "@/components/mapa/mapa-jornada";
import { BarrasDias, BarrasDisciplina, LinhaEvolucao } from "@/components/painel/graficos";
import { Missoes, type MissaoView } from "@/components/painel/missoes";
import { Botao } from "@/components/ui/botao";
import { Papel, TituloSecao } from "@/components/ui/papel";
import { Fogueira, SeloXP } from "@/components/ui/selos";
import { contarRevisoesHoje, getConcursoAtivo, getPerfil, montarTerritorios, revisoesPorTopico, statsPorTopico } from "@/lib/dados";
import { addDias, diffDias, hojeBR, inicioSemana, semanaISO } from "@/lib/datas";
import { MISSOES } from "@/lib/gamificacao";
import { progressoMissoes, streakVigente } from "@/lib/gamificacao-server";
import { prioridades } from "@/lib/plano";
import { obterPlano } from "@/lib/plano-server";
import { requireUser } from "@/lib/supabase/server";

export const metadata = { title: "Jornada" };

export default async function DashboardPage() {
  const { supabase, user } = await requireUser();
  const [perfil, concurso] = await Promise.all([getPerfil(supabase, user.id), getConcursoAtivo(supabase, user.id)]);
  const hoje = hojeBR();
  const semana = inicioSemana(hoje);
  const inicio14 = addDias(hoje, -13);
  const inicio8sem = addDias(semana, -49);

  const [{ porTopico, porDisciplina }, revisoes, revisoesHoje, prog, { data: resg }, { data: eventosSemana }, { data: sessoes }, { data: tent }, { data: sims }] =
    await Promise.all([
      statsPorTopico(supabase, user.id),
      revisoesPorTopico(supabase, user.id),
      contarRevisoesHoje(supabase, user.id),
      progressoMissoes(supabase, user.id),
      supabase.from("missoes").select("codigo, periodo").eq("user_id", user.id).in("periodo", [hoje, semanaISO(hoje)]),
      supabase.from("xp_eventos").select("xp").eq("user_id", user.id).gte("dia", semana).gt("xp", 0),
      supabase.from("sessoes_estudo").select("segundos, dia").eq("user_id", user.id).gte("dia", inicio8sem),
      supabase.from("tentativas_questoes").select("correta, created_at").eq("user_id", user.id).gte("created_at", new Date(inicio8sem + "T00:00:00-03:00").toISOString()),
      concurso
        ? supabase.from("simulados").select("acertos, total").eq("concurso_id", concurso.id).eq("status", "finalizado")
        : Promise.resolve({ data: [] as { acertos: number; total: number }[] }),
    ]);

  const streak = streakVigente(perfil.streak_atual, perfil.ultimo_dia_estudo);
  const xpSemana = (eventosSemana ?? []).reduce((s, e) => s + e.xp, 0);
  const horasSemana = (sessoes ?? []).filter((s) => s.dia >= semana).reduce((s, x) => s + x.segundos, 0) / 3600;
  const horasTotal = (sessoes ?? []).reduce((s, x) => s + x.segundos, 0) / 3600;

  const diaBR = (iso: string) => hojeBR(new Date(iso));
  const porDia = new Map<string, { t: number; c: number }>();
  for (const t of tent ?? []) {
    const d = diaBR(t.created_at);
    const v = porDia.get(d) ?? { t: 0, c: 0 };
    v.t++;
    if (t.correta) v.c++;
    porDia.set(d, v);
  }
  const ultimos14 = Array.from({ length: 14 }, (_, i) => addDias(inicio14, i)).map((dia) => ({ dia, valor: porDia.get(dia)?.t ?? 0, extra: porDia.get(dia)?.c ?? 0 }));
  const evolucao = Array.from({ length: 8 }, (_, i) => {
    const ini = addDias(inicio8sem, i * 7);
    const fim = addDias(ini, 7);
    let t = 0, c = 0;
    porDia.forEach((v, d) => {
      if (d >= ini && d < fim) {
        t += v.t;
        c += v.c;
      }
    });
    return { rotulo: `${ini.slice(8, 10)}/${ini.slice(5, 7)}`, valor: t ? Math.round((100 * c) / t) : null };
  });

  const resgatadas = new Set((resg ?? []).map((r) => r.codigo));
  const missoes: MissaoView[] = MISSOES.map((m) => ({ codigo: m.codigo, tipo: m.tipo, nome: m.nome, meta: m.meta, xp: m.xp, moedas: m.moedas, valor: m.valor(prog), resgatada: resgatadas.has(m.codigo) }));

  if (!concurso) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Sua jornada</h1>
        <MapaJornada territorios={[]} avatar={perfil.avatar} nickname={perfil.nickname ?? ""} streak={streak} revisoesHoje={0} melhorSimulado={null} totalSimulados={0} />
      </div>
    );
  }

  const territorios = montarTerritorios(concurso, porTopico, revisoes);
  const totalTop = territorios.reduce((s, t) => s + t.paradas.length, 0);
  const concl = territorios.reduce((s, t) => s + t.paradas.filter((p) => p.concluido).length, 0);
  const pctEdital = totalTop ? Math.round((100 * concl) / totalTop) : 0;
  const listaSims = sims ?? [];
  const melhor = listaSims.length ? Math.max(...listaSims.map((s) => Math.round((100 * (s.acertos ?? 0)) / Math.max(1, s.total ?? 1)))) : null;
  const recomendados = prioridades(concurso, porTopico).filter((p) => !p.concluido).slice(0, 4);
  const diasProva = concurso.data_prova ? diffDias(concurso.data_prova, hoje) : null;

  // tópicos atrasados: estavam no plano em dias anteriores desta semana e não tiveram nenhuma questão depois disso
  const plano = await obterPlano(supabase, user.id, concurso, perfil);
  const ultimaTentativaTopico = new Map<string, string>();
  {
    const { data: ult } = await supabase.from("tentativas_questoes").select("topico_id, created_at").eq("user_id", user.id).gte("created_at", new Date(semana + "T00:00:00-03:00").toISOString());
    for (const u of ult ?? []) if (u.topico_id) ultimaTentativaTopico.set(u.topico_id, diaBR(u.created_at));
  }
  const atrasados = plano.itens
    .filter((i) => i.dia < hoje && i.topico_id && (i.tipo === "questoes" || i.tipo === "teoria"))
    .filter((i) => !(ultimaTentativaTopico.get(i.topico_id!) ?? "") || ultimaTentativaTopico.get(i.topico_id!)! < i.dia)
    .filter((i, k, arr) => arr.findIndex((x) => x.topico_id === i.topico_id) === k)
    .slice(0, 4);

  const stats = [
    { r: "Edital concluído", v: `${pctEdital}%`, s: `${concl}/${totalTop} tópicos` },
    { r: "XP da semana", v: xpSemana.toLocaleString("pt-BR"), s: "conta para a liga" },
    { r: "Horas estudadas", v: `${horasSemana.toFixed(1)}h`, s: `${horasTotal.toFixed(1)}h nas últimas 8 semanas` },
    { r: "Prova", v: diasProva !== null ? (diasProva >= 0 ? `${diasProva} dias` : "passou") : "—", s: concurso.banca ?? "" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-terra">{concurso.banca ?? "concurso"} · mapa da jornada</p>
          <h1 className="text-2xl font-bold leading-tight sm:text-3xl">{concurso.nome}</h1>
        </div>
        <div className="flex items-center gap-3">
          <Fogueira streak={streak} tamanho={44} />
          <div>
            <p className="font-mono text-2xl font-semibold leading-none">{streak}</p>
            <p className="text-xs text-tinta/60">{streak === 1 ? "dia seguido" : "dias seguidos"}</p>
          </div>
          <SeloXP valor={`+${xpSemana}`} className="ml-2" />
        </div>
      </div>

      {(revisoesHoje > 0 || atrasados.length > 0) && (
        <div className="space-y-2">
          {revisoesHoje > 0 && (
            <Link href="/revisao" className="flex items-center justify-between gap-3 rounded-lg border-2 border-correcao bg-creme px-4 py-2.5 text-sm">
              <span>
                <strong className="text-correcao">{revisoesHoje} revisões</strong> vencendo hoje. Atravesse a ponte antes que esfriem.
              </span>
              <span className="font-semibold text-correcao">Revisar</span>
            </Link>
          )}
          {atrasados.length > 0 && (
            <div className="rounded-lg border-2 border-dashed border-terra bg-creme px-4 py-2.5 text-sm">
              <strong className="text-terra">Tópicos atrasados no plano:</strong>{" "}
              {atrasados.map((a, i) => (
                <span key={a.topico_id}>
                  {i > 0 && ", "}
                  <Link href={`/estudar?topico=${a.topico_id}`} className="underline underline-offset-2">{a.topico}</Link>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <Papel key={s.r} className="p-4">
            <p className="text-xs text-tinta/60">{s.r}</p>
            <p className="font-mono text-xl font-semibold sm:text-2xl">{s.v}</p>
            <p className="truncate font-mono text-[11px] text-tinta/55">{s.s}</p>
          </Papel>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="borda-traco overflow-hidden bg-pergaminho p-2 sm:p-4">
          <MapaJornada
            territorios={territorios}
            avatar={perfil.avatar}
            nickname={perfil.nickname ?? ""}
            streak={streak}
            revisoesHoje={revisoesHoje}
            melhorSimulado={melhor}
            totalSimulados={listaSims.length}
          />
        </section>

        <aside className="space-y-6">
          <Papel>
            <TituloSecao>Próximas paradas</TituloSecao>
            <ul className="space-y-2">
              {recomendados.map((r) => (
                <li key={r.topico_id}>
                  <Link href={`/estudar?topico=${r.topico_id}`} className="block rounded-lg border-2 border-dashed border-tinta/25 px-3 py-2 hover:border-tinta">
                    <span className="block text-sm font-semibold leading-snug">{r.topico}</span>
                    <span className="block font-mono text-[11px] text-tinta/60">{r.disciplina} · {r.motivo}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Botao asChild variante="terracota" className="mt-4 w-full">
              <Link href="/estudar">Estudar agora</Link>
            </Botao>
          </Papel>

          <Papel>
            <TituloSecao sub="Resgate as concluídas para ganhar XP e moedas.">Missões</TituloSecao>
            <p className="mb-2 font-mono text-[11px] uppercase text-terra">Do dia</p>
            <Missoes missoes={missoes.filter((m) => m.tipo === "diaria")} />
            <p className="mb-2 mt-4 font-mono text-[11px] uppercase text-terra">Da semana</p>
            <Missoes missoes={missoes.filter((m) => m.tipo === "semanal")} />
          </Papel>
        </aside>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Papel>
          <TituloSecao sub="Questões resolvidas e respondidas certas">Questões por dia</TituloSecao>
          <BarrasDias dados={ultimos14} rotulo="Questões por dia nos últimos 14 dias" />
        </Papel>
        <Papel>
          <TituloSecao sub="% de acerto por semana (linha tracejada = 70%)">Evolução</TituloSecao>
          <LinhaEvolucao pontos={evolucao} rotulo="Evolução da taxa de acerto nas últimas 8 semanas" />
        </Papel>
        <Papel>
          <TituloSecao>Acerto por disciplina</TituloSecao>
          <BarrasDisciplina itens={concurso.disciplinas.map((d) => ({ nome: d.nome, acertos: porDisciplina.get(d.id)?.acertos ?? 0, tentativas: porDisciplina.get(d.id)?.tentativas ?? 0 }))} />
        </Papel>
      </div>
    </div>
  );
}
