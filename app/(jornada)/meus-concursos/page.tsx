import Link from "next/link";
import { Papel, TituloSecao, Vazio } from "@/components/ui/papel";
import { Carimbo } from "@/components/ui/selos";
import { diffDias, formatarData, hojeBR } from "@/lib/datas";
import { iaConfigurada } from "@/lib/ia";
import { requireUser } from "@/lib/supabase/server";
import { NovoConcurso } from "./novo-concurso";

export const metadata = { title: "Meus concursos" };
export const maxDuration = 300;

export default async function MeusConcursosPage({ searchParams }: { searchParams: Promise<{ novo?: string }> }) {
  const { supabase, user } = await requireUser();
  const { novo } = await searchParams;
  const { data } = await supabase
    .from("concursos")
    .select("id, nome, orgao, cargo, banca, data_prova, ativo, disciplinas(id, topicos(concluido))")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  const concursos = data ?? [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Meus concursos</h1>
        <p className="text-tinta/70">Cada edital desenha um mapa. O concurso ativo é o que aparece na sua jornada.</p>
      </div>

      {(novo || concursos.length === 0) && (
        <Papel className="bg-pergaminho">
          <p className="font-titulo text-lg font-semibold">Bem-vindo! Comece pelo edital.</p>
          <p className="text-sm text-tinta/70">Envie o PDF do edital ou cole o texto. Se quiser só conhecer a plataforma, use o concurso de exemplo.</p>
        </Papel>
      )}

      <section>
        <TituloSecao sub="Envie o edital e a IA extrai órgão, cargo, banca, data, disciplinas, tópicos e pesos.">Novo concurso</TituloSecao>
        <NovoConcurso userId={user.id} ia={iaConfigurada()} />
      </section>

      <section>
        <TituloSecao>Seus editais</TituloSecao>
        {concursos.length === 0 ? (
          <Vazio titulo="Nenhum concurso ainda">Seu primeiro edital vai aparecer aqui.</Vazio>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {concursos.map((c) => {
              const tops = (c.disciplinas as { topicos: { concluido: boolean }[] }[]).flatMap((d) => d.topicos);
              const pct = tops.length ? Math.round((100 * tops.filter((t) => t.concluido).length) / tops.length) : 0;
              const dias = c.data_prova ? diffDias(c.data_prova, hojeBR()) : null;
              return (
                <Link key={c.id} href={`/concurso/${c.id}`} className="group relative block">
                  <Papel className="h-full transition-transform group-hover:-translate-y-0.5">
                    {c.ativo && <Carimbo cor="musgo" className="absolute right-4 top-4">Ativo</Carimbo>}
                    <p className="font-mono text-xs uppercase text-terra">{c.banca ?? "banca a definir"}</p>
                    <h3 className="mt-1 pr-16 text-lg font-semibold leading-snug">{c.nome}</h3>
                    <p className="text-sm text-tinta/70">{[c.orgao, c.cargo].filter(Boolean).join(" · ")}</p>
                    <div className="mt-4 flex items-end justify-between font-mono text-xs">
                      <span>
                        {c.disciplinas.length} disciplinas · {tops.length} tópicos
                      </span>
                      <span>{c.data_prova ? `prova ${formatarData(c.data_prova)}${dias !== null && dias >= 0 ? ` · ${dias}d` : ""}` : "data a definir"}</span>
                    </div>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full border-2 border-tinta bg-creme">
                      <div className="h-full bg-musgo" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-1 text-right font-mono text-xs">{pct}% do edital</p>
                  </Papel>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
