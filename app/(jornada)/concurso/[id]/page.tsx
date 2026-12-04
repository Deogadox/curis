import Link from "next/link";
import { notFound } from "next/navigation";
import { Botao } from "@/components/ui/botao";
import { Aviso, Papel, TituloSecao } from "@/components/ui/papel";
import { Carimbo } from "@/components/ui/selos";
import { getConcursoCompleto, statsPorTopico } from "@/lib/dados";
import { diffDias, formatarData, hojeBR } from "@/lib/datas";
import { requireUser } from "@/lib/supabase/server";
import type { Material } from "@/lib/tipos";
import { ativarConcurso, excluirConcurso } from "../../meus-concursos/actions";
import { DadosConcurso } from "./dados-concurso";
import { EditorEdital } from "./editor-edital";
import { Materiais } from "./materiais";

export const maxDuration = 300;

export default async function ConcursoPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ revisar?: string; exemplo?: string }> }) {
  const { id } = await params;
  const { revisar, exemplo } = await searchParams;
  const { supabase, user } = await requireUser();
  const concurso = await getConcursoCompleto(supabase, id);
  if (!concurso) notFound();
  const [{ data: mats }, { porTopico }, { data: qs }] = await Promise.all([
    supabase.from("materiais").select("id, titulo, tipo, url, disciplina_id, topico_id, total_caracteres, status, erro, created_at, paginas").eq("concurso_id", id).order("created_at", { ascending: false }),
    statsPorTopico(supabase, user.id),
    supabase.from("questoes").select("topico_id").eq("concurso_id", id),
  ]);
  const materiais = (mats ?? []).map(({ paginas, ...m }) => ({ ...m, numPaginas: (paginas as unknown[]).length })) as unknown as (Omit<Material, "paginas"> & { numPaginas: number })[];
  const questoesPorTopico: Record<string, number> = {};
  for (const q of qs ?? []) if (q.topico_id) questoesPorTopico[q.topico_id] = (questoesPorTopico[q.topico_id] ?? 0) + 1;
  const acertoPorTopico: Record<string, { t: number; a: number }> = {};
  porTopico.forEach((v, k) => (acertoPorTopico[k] = { t: v.tentativas, a: v.acertos }));

  const dias = concurso.data_prova ? diffDias(concurso.data_prova, hojeBR()) : null;
  const totalTop = concurso.disciplinas.reduce((s, d) => s + d.topicos.length, 0);
  const concl = concurso.disciplinas.reduce((s, d) => s + d.topicos.filter((t) => t.concluido).length, 0);

  return (
    <div className="space-y-8">
      {revisar && (
        <Aviso tipo="ok">
          Edital lido! Confira abaixo o que a IA extraiu e corrija o que for preciso. Os territórios já aparecem no <Link className="underline" href="/dashboard">mapa</Link>.
        </Aviso>
      )}
      {exemplo && (
        <Aviso tipo="ok">
          Concurso de exemplo criado com apostila, 10 questões e 8 flashcards de Português. Abra o <Link className="underline" href="/dashboard">mapa</Link> ou{" "}
          <Link className="underline" href="/questoes">resolva as questões</Link>.
        </Aviso>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase text-terra">{concurso.banca ?? "banca a definir"}</p>
          <h1 className="text-3xl font-bold leading-tight">{concurso.nome}</h1>
          <p className="text-tinta/70">{[concurso.orgao, concurso.cargo].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="flex items-center gap-2">
          {concurso.ativo ? (
            <Carimbo cor="musgo" className="text-sm">No mapa</Carimbo>
          ) : (
            <form action={ativarConcurso.bind(null, concurso.id)}>
              <Botao variante="musgo" tamanho="p">Usar no mapa</Botao>
            </form>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          ["Prova", concurso.data_prova ? formatarData(concurso.data_prova, { day: "2-digit", month: "short", year: "numeric" }) : "a definir"],
          ["Faltam", dias !== null ? (dias >= 0 ? `${dias} dias` : "prova passou") : "—"],
          ["Edital concluído", `${totalTop ? Math.round((100 * concl) / totalTop) : 0}%`],
          ["Vagas · salário", [concurso.vagas, concurso.salario].filter(Boolean).join(" · ") || "—"],
        ].map(([r, v]) => (
          <Papel key={r} className="p-4">
            <p className="text-xs text-tinta/60">{r}</p>
            <p className="font-mono text-lg font-semibold">{v}</p>
          </Papel>
        ))}
      </div>

      <section>
        <TituloSecao sub="Marque os tópicos que você já dominou. A porcentagem de cada disciplina move o mapa.">Checklist do edital</TituloSecao>
        <EditorEdital
          concursoId={concurso.id}
          disciplinas={concurso.disciplinas.map((d) => ({
            id: d.id,
            nome: d.nome,
            peso: Number(d.peso),
            num_questoes: d.num_questoes,
            topicos: d.topicos.map((t) => ({ id: t.id, nome: t.nome, concluido: t.concluido })),
          }))}
          questoesPorTopico={questoesPorTopico}
          acertoPorTopico={acertoPorTopico}
          editarInicial={Boolean(revisar)}
        />
      </section>

      <section>
        <TituloSecao sub="Apostilas, slides, anotações e links. Eles são a única fonte das questões, flashcards e resumos.">Material de estudo</TituloSecao>
        <Materiais
          userId={user.id}
          concursoId={concurso.id}
          materiais={materiais}
          disciplinas={concurso.disciplinas.map((d) => ({ id: d.id, nome: d.nome, topicos: d.topicos.map((t) => ({ id: t.id, nome: t.nome })) }))}
        />
      </section>

      <section>
        <TituloSecao>Dados do concurso</TituloSecao>
        <DadosConcurso
          concurso={{
            id: concurso.id,
            nome: concurso.nome,
            orgao: concurso.orgao ?? "",
            cargo: concurso.cargo ?? "",
            banca: concurso.banca ?? "",
            data_prova: concurso.data_prova ?? "",
            salario: concurso.salario ?? "",
            vagas: concurso.vagas ?? "",
          }}
        />
        <form action={excluirConcurso.bind(null, concurso.id)} className="mt-6">
          <Botao variante="perigo" tamanho="p">Excluir concurso</Botao>
        </form>
      </section>
    </div>
  );
}
