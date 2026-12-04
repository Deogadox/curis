import Link from "next/link";
import { reajustarPlano } from "@/app/actions/plano";
import { Botao } from "@/components/ui/botao";
import { Papel, Vazio } from "@/components/ui/papel";
import { getConcursoAtivo, getPerfil } from "@/lib/dados";
import { addDias, formatarData, hojeBR, inicioSemana, nomeDiaSemana } from "@/lib/datas";
import { obterPlano } from "@/lib/plano-server";
import { requireUser } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata = { title: "Plano de estudos" };

const COR = { teoria: "border-l-musgo", questoes: "border-l-terracota", revisao: "border-l-correcao", simulado: "border-l-dourado" };
const NOME = { teoria: "Teoria + resumo", questoes: "Questões", revisao: "Revisão", simulado: "Simulado" };

export default async function PlanoPage() {
  const { supabase, user } = await requireUser();
  const [concurso, perfil] = await Promise.all([getConcursoAtivo(supabase, user.id), getPerfil(supabase, user.id)]);
  if (!concurso) return <Vazio titulo="Cadastre um edital para gerar o plano"><Link href="/meus-concursos" className="underline">Meus concursos</Link></Vazio>;
  const plano = await obterPlano(supabase, user.id, concurso, perfil);
  const hoje = hojeBR();
  const semana = inicioSemana(hoje);
  const dias = Array.from({ length: 7 }, (_, i) => addDias(semana, i));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Plano da semana</h1>
          <p className="text-sm text-tinta/70">
            {perfil.horas_dia}h por dia · prioriza o peso no edital e onde você mais erra. Reajustado em{" "}
            {new Date(plano.geradoEm).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}.
          </p>
        </div>
        <form action={reajustarPlano}>
          <Botao variante="contorno">Reajustar agora</Botao>
        </form>
      </div>
      <p className="text-xs text-tinta/60">O plano se reajusta sozinho a cada 15 questões respondidas ou a cada 2 dias. Mude suas horas por dia em Ajustes.</p>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {dias.map((d) => {
          const itens = plano.itens.filter((i) => i.dia === d);
          const total = itens.reduce((s, i) => s + i.minutos, 0);
          return (
            <Papel key={d} className={cn("p-4", d === hoje && "ring-3 ring-dourado", d < hoje && "opacity-60")}>
              <div className="mb-2 flex items-baseline justify-between">
                <p className="font-titulo text-lg font-semibold capitalize">
                  {nomeDiaSemana(d)} <span className="font-mono text-xs font-normal text-tinta/60">{formatarData(d)}</span>
                </p>
                <span className="font-mono text-xs">{Math.floor(total / 60)}h{String(total % 60).padStart(2, "0")}</span>
              </div>
              {itens.length ? (
                <ul className="space-y-1.5">
                  {itens.map((it, k) => (
                    <li key={k} className={cn("border-l-4 pl-2", COR[it.tipo])}>
                      <Link href={it.tipo === "revisao" ? "/revisao" : it.tipo === "simulado" ? "/simulado" : `/estudar?topico=${it.topico_id}`} className="block hover:underline">
                        <span className="block text-sm leading-snug">{it.topico}</span>
                        <span className="block font-mono text-[11px] text-tinta/60">
                          {it.minutos} min · {NOME[it.tipo]} · {it.disciplina}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-tinta/50">{d < hoje ? "—" : "Descanso"}</p>
              )}
            </Papel>
          );
        })}
      </div>
    </div>
  );
}
