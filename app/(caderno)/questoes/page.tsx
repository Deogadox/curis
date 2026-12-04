import Link from "next/link";
import { Star } from "lucide-react";
import { MiniTrilha } from "@/components/shell/mini-trilha";
import { SessaoQuestoes } from "@/components/estudo/sessao-questoes";
import type { QuestaoComFonte } from "@/components/estudo/questao-card";
import { Botao } from "@/components/ui/botao";
import { Vazio } from "@/components/ui/papel";
import { getConcursoAtivo, statsPorTopico } from "@/lib/dados";
import { iaConfigurada } from "@/lib/ia";
import { requireUser } from "@/lib/supabase/server";
import { BANCAS, DIFICULDADES, type Banca } from "@/lib/tipos";
import { cn } from "@/lib/utils";
import { GeradorQuestoes } from "./gerador";

export const metadata = { title: "Questões" };
export const maxDuration = 300;

type SP = { gerar?: string; praticar?: string; ids?: string; disciplina?: string; topico?: string; material?: string; banca?: string; dificuldade?: string; filtro?: string };

export default async function QuestoesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase, user } = await requireUser();
  const concurso = await getConcursoAtivo(supabase, user.id);

  if (!concurso) {
    return (
      <Vazio titulo="Cadastre um edital primeiro">
        <Link href="/meus-concursos" className="font-semibold text-terracota underline">Ir para Meus concursos</Link>
      </Vazio>
    );
  }

  let q = supabase.from("questoes").select("*, materiais(titulo)").eq("concurso_id", concurso.id);
  if (sp.ids) q = q.in("id", sp.ids.split(",").slice(0, 50));
  if (sp.disciplina) q = q.eq("disciplina_id", sp.disciplina);
  if (sp.topico) q = q.eq("topico_id", sp.topico);
  if (sp.banca) q = q.eq("banca", sp.banca);
  if (sp.dificuldade) q = q.eq("dificuldade", sp.dificuldade);
  if (sp.filtro === "favoritas") q = q.eq("favorita", true);
  if (sp.filtro === "denunciadas") q = q.eq("denunciada", true);
  const { data } = await q.order("created_at", { ascending: false }).limit(500);
  const questoes: QuestaoComFonte[] = (data ?? []).map((x) => ({ ...x, material_titulo: (x.materiais as { titulo: string } | null)?.titulo ?? null }));

  const { data: tent } = await supabase.from("tentativas_questoes").select("questao_id, correta").eq("user_id", user.id);
  const respondidas = new Map<string, boolean>();
  for (const t of tent ?? []) respondidas.set(t.questao_id, t.correta);

  const disc = concurso.disciplinas.find((d) => d.id === sp.disciplina);
  const topico = disc?.topicos.find((t) => t.id === sp.topico);

  // ---------- modo prática ----------
  if (sp.praticar) {
    let lista = questoes.filter((x) => !x.denunciada);
    if (sp.filtro === "erradas") lista = lista.filter((x) => respondidas.get(x.id) === false);
    if (!sp.ids) {
      const novas = lista.filter((x) => !respondidas.has(x.id));
      const resto = lista.filter((x) => respondidas.has(x.id));
      lista = [...novas.sort(() => Math.random() - 0.5), ...resto.sort(() => Math.random() - 0.5)].slice(0, 20);
    }
    const { porTopico } = await statsPorTopico(supabase, user.id);
    const st = sp.topico ? porTopico.get(sp.topico) : undefined;
    return (
      <div>
        <div className="esconder-no-foco mb-6">
          <MiniTrilha disciplina={disc?.nome ?? "Todas as disciplinas"} topico={topico?.nome} pct={st ? Math.round((100 * st.acertos) / st.tentativas) : null} />
        </div>
        {lista.length ? (
          <SessaoQuestoes questoes={lista} topicoId={sp.topico ?? null} voltarHref="/questoes" />
        ) : (
          <Vazio titulo="Nenhuma questão para praticar com esse filtro">
            <Link href="/questoes?gerar=1" className="font-semibold text-terracota underline">Gerar questões</Link>
          </Vazio>
        )}
      </div>
    );
  }

  // ---------- banco de questões ----------
  const { data: mats } = await supabase.from("materiais").select("id, titulo, disciplina_id").eq("concurso_id", concurso.id).eq("status", "pronto");
  const nomeDisc = new Map(concurso.disciplinas.map((d) => [d.id, d.nome]));
  const nomeTop = new Map(concurso.disciplinas.flatMap((d) => d.topicos.map((t) => [t.id, t.nome])));
  const params = (extra: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ disciplina: sp.disciplina, topico: sp.topico, banca: sp.banca, dificuldade: sp.dificuldade, filtro: sp.filtro, ...extra })) if (v) u.set(k, v);
    return u.toString();
  };
  const bancaPadrao = (BANCAS.some((b) => b.valor === concurso.banca) ? concurso.banca : "MULTIPLA") as Banca;

  return (
    <div className="space-y-6">
      <MiniTrilha disciplina={concurso.nome} topico="Banco de questões" />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Questões</h1>
          <p className="text-sm text-tinta/70">{questoes.length} questões com esse filtro · {questoes.filter((x) => respondidas.has(x.id)).length} já resolvidas</p>
        </div>
        <div className="flex gap-2">
          <Botao asChild variante="contorno">
            <Link href={`/questoes?${params({ gerar: sp.gerar ? undefined : "1" })}`}>{sp.gerar ? "Fechar gerador" : "Gerar com IA"}</Link>
          </Botao>
          <Botao asChild variante="terracota">
            <Link href={`/questoes?${params({ praticar: "1" })}`}>Praticar</Link>
          </Botao>
        </div>
      </div>

      {sp.gerar && (
        <GeradorQuestoes
          disciplinas={concurso.disciplinas.map((d) => ({ id: d.id, nome: d.nome, topicos: d.topicos.map((t) => ({ id: t.id, nome: t.nome })) }))}
          materiais={mats ?? []}
          bancaPadrao={bancaPadrao}
          inicial={{ disciplina: sp.disciplina, topico: sp.topico, material: sp.material }}
          ia={iaConfigurada()}
        />
      )}

      <form className="grid gap-2 sm:grid-cols-5" action="/questoes">
        <select name="disciplina" defaultValue={sp.disciplina ?? ""} className="h-9 rounded-lg border-2 border-tinta/40 bg-creme px-2 text-sm">
          <option value="">Todas as disciplinas</option>
          {concurso.disciplinas.map((d) => (
            <option key={d.id} value={d.id}>{d.nome}</option>
          ))}
        </select>
        <select name="banca" defaultValue={sp.banca ?? ""} className="h-9 rounded-lg border-2 border-tinta/40 bg-creme px-2 text-sm">
          <option value="">Todas as bancas</option>
          {BANCAS.map((b) => (
            <option key={b.valor} value={b.valor}>{b.nome}</option>
          ))}
        </select>
        <select name="dificuldade" defaultValue={sp.dificuldade ?? ""} className="h-9 rounded-lg border-2 border-tinta/40 bg-creme px-2 text-sm">
          <option value="">Toda dificuldade</option>
          {DIFICULDADES.map((d) => (
            <option key={d.valor} value={d.valor}>{d.nome}</option>
          ))}
        </select>
        <select name="filtro" defaultValue={sp.filtro ?? ""} className="h-9 rounded-lg border-2 border-tinta/40 bg-creme px-2 text-sm">
          <option value="">Todas</option>
          <option value="favoritas">Favoritas</option>
          <option value="erradas">Que errei</option>
          <option value="denunciadas">Com erro denunciado</option>
        </select>
        <Botao variante="contorno" tamanho="p" className="h-9">Filtrar</Botao>
      </form>

      {questoes.length === 0 ? (
        <Vazio titulo="Nenhuma questão por aqui">Envie uma apostila na página do concurso e gere questões com a IA.</Vazio>
      ) : (
        <ul className="divide-y-2 divide-dashed divide-tinta/15">
          {(sp.filtro === "erradas" ? questoes.filter((x) => respondidas.get(x.id) === false) : questoes).map((x) => {
            const r = respondidas.get(x.id);
            return (
              <li key={x.id} className="py-3">
                <div className="flex items-start gap-3">
                  <span className={cn("mt-1 size-2.5 shrink-0 rounded-full border border-tinta", r === undefined ? "bg-transparent" : r ? "bg-musgo" : "bg-correcao")} title={r === undefined ? "não resolvida" : r ? "acertou" : "errou"} />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm">{x.enunciado}</p>
                    <p className="mt-1 font-mono text-[11px] text-tinta/55">
                      {x.banca} · {x.dificuldade} · {nomeDisc.get(x.disciplina_id ?? "") ?? ""}
                      {x.topico_id ? ` › ${nomeTop.get(x.topico_id) ?? ""}` : ""}
                      {x.fonte_pagina ? ` · pág. ${x.fonte_pagina}` : ""}
                      {x.denunciada ? " · com erro denunciado" : ""}
                      {x.editada ? " · editada" : ""}
                    </p>
                  </div>
                  {x.favorita && <Star className="size-4 shrink-0 text-dourado" fill="currentColor" />}
                  <div className="flex shrink-0 gap-3 text-xs font-semibold">
                    <Link href={`/questoes?praticar=1&ids=${x.id}`} className="text-terracota hover:underline">Resolver</Link>
                    <Link href={`/questoes/${x.id}/editar`} className="text-tinta/70 hover:underline">Editar</Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
