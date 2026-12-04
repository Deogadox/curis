import { Papel, TituloSecao } from "@/components/ui/papel";
import { Fogueira, Moeda, Selo, TokenAvatar } from "@/components/ui/selos";
import { getPerfil } from "@/lib/dados";
import { CONQUISTAS, ITENS_GRATIS, LOJA, nomeNivel, progressoNivel } from "@/lib/gamificacao";
import { estatisticas, streakVigente } from "@/lib/gamificacao-server";
import { requireUser } from "@/lib/supabase/server";
import { EditarAvatar, Loja } from "./cliente";

export const metadata = { title: "Perfil" };

export default async function PerfilPage() {
  const { supabase, user } = await requireUser();
  const [perfil, stats, { data: conq }, { data: inv }] = await Promise.all([
    getPerfil(supabase, user.id),
    estatisticas(supabase, user.id),
    supabase.from("conquistas").select("codigo, desbloqueada_em").eq("user_id", user.id),
    supabase.from("inventario").select("item_codigo").eq("user_id", user.id),
  ]);
  const n = progressoNivel(perfil.xp);
  const tem = new Set((inv ?? []).map((i) => i.item_codigo));
  const desbloq = new Map((conq ?? []).map((c) => [c.codigo, c.desbloqueada_em]));
  const comprados = LOJA.filter((i) => tem.has(i.codigo));
  const streak = streakVigente(perfil.streak_atual, perfil.ultimo_dia_estudo);

  return (
    <div className="space-y-8">
      <Papel className="flex flex-col items-center gap-5 sm:flex-row">
        <TokenAvatar avatar={perfil.avatar} tamanho={110} />
        <div className="flex-1 text-center sm:text-left">
          <h1 className="text-3xl font-bold">{perfil.nickname}</h1>
          {perfil.titulo && <p className="italic text-terra">{perfil.titulo}</p>}
          <p className="mt-1 font-mono text-sm">
            Nível {n.nivel} · {nomeNivel(n.nivel)}
          </p>
          <div className="mx-auto mt-2 h-3 max-w-sm overflow-hidden rounded-full border-2 border-tinta bg-creme sm:mx-0">
            <div className="h-full bg-dourado" style={{ width: `${Math.round(n.pct * 100)}%` }} />
          </div>
          <p className="mt-1 font-mono text-xs text-tinta/60">
            {n.atual}/{n.necessario} XP para o nível {n.nivel + 1} · {perfil.xp.toLocaleString("pt-BR")} XP no total
          </p>
        </div>
        <div className="flex gap-6 text-center">
          <div>
            <Fogueira streak={streak} tamanho={44} className="mx-auto" />
            <p className="font-mono text-sm font-semibold">{streak} {streak === 1 ? "dia" : "dias"}</p>
            <p className="text-[11px] text-tinta/60">recorde {perfil.streak_max}</p>
          </div>
          <div>
            <div className="flex h-11 items-center justify-center"><Moeda valor={perfil.moedas} className="text-lg" /></div>
            <p className="text-[11px] text-tinta/60">moedas</p>
          </div>
        </div>
      </Papel>

      <div className="grid gap-3 sm:grid-cols-4">
        {[
          ["Questões", stats.totalQuestoes],
          ["Acertos", stats.totalAcertos],
          ["Simulados", stats.simulados],
          ["Tópicos concluídos", stats.topicosConcluidos],
        ].map(([r, v]) => (
          <Papel key={r} className="p-4 text-center">
            <p className="font-mono text-2xl font-semibold">{Number(v).toLocaleString("pt-BR")}</p>
            <p className="text-xs text-tinta/60">{r}</p>
          </Papel>
        ))}
      </div>

      <section>
        <TituloSecao sub={`${desbloq.size} de ${CONQUISTAS.length} selos carimbados`}>Conquistas</TituloSecao>
        <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          {CONQUISTAS.map((c) => {
            const d = desbloq.get(c.codigo);
            return (
              <div key={c.codigo} className="flex flex-col items-center text-center" title={c.descricao}>
                <Selo simbolo={c.simbolo} nome={c.nome} bloqueado={!d} tamanho={92} />
                <p className="mt-1 text-xs font-semibold leading-tight">{c.nome}</p>
                <p className="text-[11px] leading-tight text-tinta/60">{d ? new Date(d).toLocaleDateString("pt-BR") : c.descricao}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <TituloSecao sub="Use os itens comprados no seu token.">Avatar, título e tema</TituloSecao>
        <EditarAvatar
          avatar={perfil.avatar}
          titulo={perfil.titulo}
          tema={perfil.tema}
          simbolos={[...ITENS_GRATIS.simbolos, ...comprados.filter((i) => i.tipo === "simbolo").map((i) => i.valor)]}
          cores={[...ITENS_GRATIS.cores, ...comprados.filter((i) => i.tipo === "cor").map((i) => i.valor)]}
          molduras={[...ITENS_GRATIS.molduras, ...comprados.filter((i) => i.tipo === "moldura").map((i) => i.valor)]}
          titulos={comprados.filter((i) => i.tipo === "titulo").map((i) => i.valor)}
          temas={["pergaminho", ...comprados.filter((i) => i.tipo === "tema").map((i) => i.valor)]}
        />
      </section>

      <section>
        <TituloSecao sub="Gaste moedas para desbloquear símbolos, tintas, molduras, títulos e temas.">Loja do mercador</TituloSecao>
        <Loja itens={LOJA.map((i) => ({ ...i, comprado: tem.has(i.codigo) }))} moedas={perfil.moedas} />
      </section>
    </div>
  );
}
