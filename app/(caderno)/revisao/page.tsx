import Link from "next/link";
import { MiniTrilha } from "@/components/shell/mini-trilha";
import { SessaoFlashcards, type FlashcardComFonte } from "@/components/estudo/sessao-flashcards";
import { SessaoQuestoes } from "@/components/estudo/sessao-questoes";
import type { QuestaoComFonte } from "@/components/estudo/questao-card";
import { Botao } from "@/components/ui/botao";
import { Vazio } from "@/components/ui/papel";
import { addDias, formatarData, hojeBR } from "@/lib/datas";
import { ESCADA } from "@/lib/revisao";
import { requireUser } from "@/lib/supabase/server";

export const metadata = { title: "Revisão" };

export default async function RevisaoPage({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const { tipo } = await searchParams;
  const { supabase, user } = await requireUser();
  const hoje = hojeBR();
  const { data: revs } = await supabase
    .from("revisoes")
    .select("item_tipo, item_id, etapa, proxima_em")
    .eq("user_id", user.id)
    .eq("ativa", true)
    .lte("proxima_em", addDias(hoje, 7))
    .order("proxima_em");
  const vencidas = (revs ?? []).filter((r) => r.proxima_em <= hoje);
  const proximas = (revs ?? []).filter((r) => r.proxima_em > hoje);
  const idsQ = vencidas.filter((r) => r.item_tipo === "questao").map((r) => r.item_id);
  const idsF = vencidas.filter((r) => r.item_tipo === "flashcard").map((r) => r.item_id);

  const [{ data: qs }, { data: fs }] = await Promise.all([
    idsQ.length ? supabase.from("questoes").select("*, materiais(titulo)").in("id", idsQ) : Promise.resolve({ data: [] as never[] }),
    idsF.length ? supabase.from("flashcards").select("*, materiais(titulo)").in("id", idsF) : Promise.resolve({ data: [] as never[] }),
  ]);
  const questoes: QuestaoComFonte[] = (qs ?? []).map((x: any) => ({ ...x, material_titulo: x.materiais?.titulo ?? null }));
  const cards: FlashcardComFonte[] = (fs ?? []).map((x: any) => ({ ...x, material_titulo: x.materiais?.titulo ?? null }));

  const porDia = new Map<string, number>();
  for (const r of proximas) porDia.set(r.proxima_em, (porDia.get(r.proxima_em) ?? 0) + 1);

  if (tipo === "questoes" && questoes.length) {
    return (
      <div>
        <div className="esconder-no-foco mb-6"><MiniTrilha disciplina="Revisão" topico="Questões que você errou" /></div>
        <SessaoQuestoes questoes={questoes} origem="revisao" voltarHref="/revisao" />
      </div>
    );
  }
  if (tipo === "flashcards" && cards.length) {
    return (
      <div>
        <div className="esconder-no-foco mb-6"><MiniTrilha disciplina="Revisão" topico="Flashcards" /></div>
        <SessaoFlashcards cards={cards} revisao />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <MiniTrilha disciplina="Revisão espaçada" extra={`escada ${ESCADA.join("·")} dias`} />
      <div>
        <h1 className="text-3xl font-bold">Revisão de hoje</h1>
        <p className="text-sm text-tinta/70">
          Questões erradas e flashcards voltam em 1, 3, 7, 15 e 30 dias. Errou de novo, a escada recomeça.
        </p>
      </div>
      {vencidas.length === 0 ? (
        <Vazio titulo="Ponte livre: nenhuma revisão vencendo hoje">Continue resolvendo questões. O que você errar aparece aqui amanhã.</Vazio>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border-2 border-tinta bg-creme p-5">
            <p className="font-mono text-3xl font-semibold">{questoes.length}</p>
            <p className="font-titulo text-lg">questões para revisar</p>
            {questoes.length > 0 && (
              <Botao asChild variante="terracota" className="mt-4">
                <Link href="/revisao?tipo=questoes">Revisar questões</Link>
              </Botao>
            )}
          </div>
          <div className="rounded-xl border-2 border-tinta bg-creme p-5">
            <p className="font-mono text-3xl font-semibold">{cards.length}</p>
            <p className="font-titulo text-lg">flashcards para revisar</p>
            {cards.length > 0 && (
              <Botao asChild variante="musgo" className="mt-4">
                <Link href="/revisao?tipo=flashcards">Revisar flashcards</Link>
              </Botao>
            )}
          </div>
        </div>
      )}
      {porDia.size > 0 && (
        <section>
          <h2 className="mb-2 font-titulo text-lg font-semibold">Próximos 7 dias</h2>
          <ul className="flex flex-wrap gap-2">
            {[...porDia.entries()].map(([d, n]) => (
              <li key={d} className="rounded-lg border-2 border-dashed border-tinta/30 px-3 py-1.5 font-mono text-sm">
                {formatarData(d, { weekday: "short", day: "2-digit" })}: {n}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
