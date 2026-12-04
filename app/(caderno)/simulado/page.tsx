import Link from "next/link";
import { MiniTrilha } from "@/components/shell/mini-trilha";
import { Vazio } from "@/components/ui/papel";
import { getConcursoAtivo } from "@/lib/dados";
import { formatarData } from "@/lib/datas";
import { requireUser } from "@/lib/supabase/server";
import { MontarSimulado } from "./montar";

export const metadata = { title: "Simulado" };

export default async function SimuladoPage() {
  const { supabase, user } = await requireUser();
  const concurso = await getConcursoAtivo(supabase, user.id);
  if (!concurso) return <Vazio titulo="Cadastre um edital primeiro"><Link href="/meus-concursos" className="underline">Meus concursos</Link></Vazio>;
  const [{ data: qs }, { data: sims }] = await Promise.all([
    supabase.from("questoes").select("disciplina_id").eq("concurso_id", concurso.id).eq("denunciada", false),
    supabase.from("simulados").select("id, titulo, status, acertos, total, duracao_min, created_at").eq("concurso_id", concurso.id).order("created_at", { ascending: false }),
  ]);
  const cont = new Map<string, number>();
  for (const q of qs ?? []) cont.set(q.disciplina_id, (cont.get(q.disciplina_id) ?? 0) + 1);

  return (
    <div className="space-y-8">
      <MiniTrilha disciplina={concurso.nome} topico="Castelo do Simulado" />
      <div>
        <h1 className="text-3xl font-bold">Simulado</h1>
        <p className="text-sm text-tinta/70">Monte uma prova cronometrada com as questões do seu banco, na proporção do edital.</p>
      </div>
      <MontarSimulado
        disciplinas={concurso.disciplinas.map((d) => ({ id: d.id, nome: d.nome, num_questoes: d.num_questoes, peso: Number(d.peso), disponiveis: cont.get(d.id) ?? 0 }))}
      />
      <section>
        <h2 className="mb-3 font-titulo text-xl font-semibold">Seus simulados</h2>
        {!sims?.length ? (
          <Vazio titulo="Nenhum simulado ainda">O castelo espera o primeiro cerco.</Vazio>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-tinta text-left font-mono text-xs uppercase text-tinta/60">
                <th className="py-2">Simulado</th>
                <th>Data</th>
                <th className="text-right">Resultado</th>
              </tr>
            </thead>
            <tbody>
              {sims.map((s) => (
                <tr key={s.id} className="border-b border-dashed border-tinta/20">
                  <td className="py-2">
                    <Link href={`/simulado/${s.id}`} className="font-semibold hover:underline">{s.titulo}</Link>
                  </td>
                  <td className="font-mono text-xs">{formatarData(s.created_at)}</td>
                  <td className="text-right font-mono">
                    {s.status === "finalizado" ? `${s.acertos}/${s.total} · ${Math.round((100 * (s.acertos ?? 0)) / Math.max(1, s.total ?? 1))}%` : <Link href={`/simulado/${s.id}`} className="text-terracota underline">continuar</Link>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
