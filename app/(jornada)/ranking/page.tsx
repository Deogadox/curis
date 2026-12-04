import { AvatarForma } from "@/components/ui/selos";
import { Papel } from "@/components/ui/papel";
import { addDias, formatarData, hojeBR, inicioSemana } from "@/lib/datas";
import { nivelDoXp } from "@/lib/gamificacao";
import { requireUser } from "@/lib/supabase/server";
import type { Avatar } from "@/lib/tipos";
import { cn } from "@/lib/utils";
import { AdicionarAmigo } from "./adicionar-amigo";
import Link from "next/link";

export const metadata = { title: "Liga semanal" };

type Linha = { user_id: string; nickname: string | null; avatar: Avatar; titulo: string | null; xp_semana: number; nivel_xp: number };

const DIVISOES = [
  { ate: 3, nome: "Promoção", cor: "text-musgo" },
  { ate: 10, nome: "Permanência", cor: "text-tinta/60" },
];

export default async function RankingPage({ searchParams }: { searchParams: Promise<{ liga?: string }> }) {
  const { liga } = await searchParams;
  const amigos = liga === "amigos";
  const { supabase, user } = await requireUser();
  const semana = inicioSemana(hojeBR());
  const { data, error } = await supabase.rpc("ranking_semanal", { inicio: semana, apenas_amigos: amigos });
  const linhas = (data ?? []) as Linha[];
  const fim = addDias(semana, 6);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Liga semanal</h1>
          <p className="text-sm text-tinta/70">
            Quadro do torneio de {formatarData(semana)} a {formatarData(fim)}. Vale o XP ganho na semana.
          </p>
        </div>
        <div className="flex rounded-lg border-2 border-tinta text-sm">
          <Link href="/ranking" className={cn("px-3 py-1.5", !amigos && "bg-tinta text-creme")}>Geral</Link>
          <Link href="/ranking?liga=amigos" className={cn("px-3 py-1.5", amigos && "bg-tinta text-creme")}>Amigos</Link>
        </div>
      </div>
      {error && <p className="text-sm text-correcao">Não foi possível carregar o ranking: {error.message}</p>}

      <Papel className="overflow-x-auto p-0">
        <table className="w-full min-w-[480px] border-collapse text-sm">
          <thead>
            <tr className="border-b-[3px] border-double border-tinta font-mono text-[11px] uppercase tracking-wider text-tinta/70">
              <th className="w-14 px-3 py-2 text-left">Pos.</th>
              <th className="px-3 py-2 text-left">Competidor</th>
              <th className="px-3 py-2 text-right">Nível</th>
              <th className="px-3 py-2 text-right">XP semana</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l, i) => {
              const eu = l.user_id === user.id;
              const div = DIVISOES.find((d) => i < d.ate);
              return (
                <tr key={l.user_id} className={cn("border-b border-dashed border-tinta/20", eu && "bg-dourado/15", i === 2 && "border-b-2 border-solid border-musgo/60")}>
                  <td className="px-3 py-2">
                    <span className={cn("inline-flex size-7 items-center justify-center rounded-full border-2 font-mono text-xs font-semibold", i < 3 ? "border-tinta bg-dourado" : "border-tinta/40")}>
                      {i + 1}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <svg width="30" height="30" viewBox="-30 -30 60 60" aria-hidden>
                        <AvatarForma avatar={l.avatar} />
                      </svg>
                      <div>
                        <p className="font-semibold">
                          {l.nickname ?? "anônimo"} {eu && <span className="font-mono text-[11px] text-terra">(você)</span>}
                        </p>
                        {l.titulo && <p className="text-[11px] italic text-tinta/60">{l.titulo}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right font-mono">{nivelDoXp(l.nivel_xp)}</td>
                  <td className="px-3 py-2 text-right font-mono font-semibold">
                    {Number(l.xp_semana).toLocaleString("pt-BR")}
                    {div && i < 3 && <span className={cn("ml-2 text-[10px] uppercase", div.cor)}>▲</span>}
                  </td>
                </tr>
              );
            })}
            {!linhas.length && (
              <tr>
                <td colSpan={4} className="px-3 py-8 text-center text-tinta/60">
                  Ninguém pontuou ainda nesta semana.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Papel>
      <p className="font-mono text-xs text-tinta/60">Os 3 primeiros ficam na zona de promoção (linha verde). A liga reinicia toda segunda-feira.</p>

      <Papel>
        <p className="font-titulo text-lg font-semibold">Chamar amigos para a liga</p>
        <p className="mb-3 text-sm text-tinta/70">Adicione pelo nickname para competir na liga de amigos.</p>
        <AdicionarAmigo />
      </Papel>
    </div>
  );
}
