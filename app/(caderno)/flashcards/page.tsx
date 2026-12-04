import Link from "next/link";
import { MiniTrilha } from "@/components/shell/mini-trilha";
import { SessaoFlashcards, type FlashcardComFonte } from "@/components/estudo/sessao-flashcards";
import { Botao } from "@/components/ui/botao";
import { Vazio } from "@/components/ui/papel";
import { getConcursoAtivo } from "@/lib/dados";
import { iaConfigurada } from "@/lib/ia";
import { requireUser } from "@/lib/supabase/server";
import { GeradorFlashcards } from "./gerador";

export const metadata = { title: "Flashcards" };
export const maxDuration = 300;

export default async function FlashcardsPage({ searchParams }: { searchParams: Promise<{ disciplina?: string; topico?: string; estudar?: string }> }) {
  const sp = await searchParams;
  const { supabase, user } = await requireUser();
  const concurso = await getConcursoAtivo(supabase, user.id);
  if (!concurso) return <Vazio titulo="Cadastre um edital primeiro"><Link href="/meus-concursos" className="underline">Meus concursos</Link></Vazio>;

  const discIds = concurso.disciplinas.map((d) => d.id);
  let q = supabase.from("flashcards").select("*, materiais(titulo)").in("disciplina_id", discIds.length ? discIds : ["00000000-0000-0000-0000-000000000000"]);
  if (sp.disciplina) q = q.eq("disciplina_id", sp.disciplina);
  if (sp.topico) q = q.eq("topico_id", sp.topico);
  const { data } = await q.order("created_at");
  const cards: FlashcardComFonte[] = (data ?? []).map((c) => ({ ...c, material_titulo: (c.materiais as { titulo: string } | null)?.titulo ?? null }));
  const disc = concurso.disciplinas.find((d) => d.id === sp.disciplina);
  const top = disc?.topicos.find((t) => t.id === sp.topico);

  if (sp.estudar && cards.length) {
    return (
      <div>
        <div className="esconder-no-foco mb-6">
          <MiniTrilha disciplina={disc?.nome ?? "Flashcards"} topico={top?.nome} />
        </div>
        <SessaoFlashcards cards={cards.sort(() => Math.random() - 0.5)} topicoId={sp.topico ?? null} />
      </div>
    );
  }

  const porDisc = concurso.disciplinas.map((d) => ({ d, n: cards.filter((c) => c.disciplina_id === d.id).length })).filter((x) => x.n || !sp.disciplina);

  return (
    <div className="space-y-6">
      <MiniTrilha disciplina={concurso.nome} topico="Flashcards" />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Flashcards</h1>
          <p className="text-sm text-tinta/70">{cards.length} cartões. Os que você avaliar entram na revisão espaçada.</p>
        </div>
        {cards.length > 0 && (
          <Botao asChild variante="terracota">
            <Link href={`/flashcards?estudar=1${sp.disciplina ? `&disciplina=${sp.disciplina}` : ""}${sp.topico ? `&topico=${sp.topico}` : ""}`}>Estudar baralho</Link>
          </Botao>
        )}
      </div>
      <GeradorFlashcards
        ia={iaConfigurada()}
        inicial={{ disciplina: sp.disciplina, topico: sp.topico }}
        disciplinas={concurso.disciplinas.map((d) => ({ id: d.id, nome: d.nome, topicos: d.topicos.map((t) => ({ id: t.id, nome: t.nome })) }))}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {porDisc.map(({ d, n }) => (
          <Link key={d.id} href={`/flashcards?estudar=1&disciplina=${d.id}`} className="rounded-xl border-2 border-tinta/30 bg-creme p-4 hover:border-tinta">
            <p className="font-titulo font-semibold">{d.nome}</p>
            <p className="font-mono text-xs text-tinta/60">{n} cartões</p>
          </Link>
        ))}
      </div>
      {cards.length > 0 && (
        <details className="rounded-xl border-2 border-dashed border-tinta/25 p-4">
          <summary className="cursor-pointer font-semibold">Ver todos os cartões</summary>
          <ul className="mt-3 divide-y divide-dashed divide-tinta/15 text-sm">
            {cards.map((c) => (
              <li key={c.id} className="grid gap-1 py-2 sm:grid-cols-2 sm:gap-4">
                <span className="font-semibold">{c.frente}</span>
                <span className="text-tinta/75">{c.verso}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
