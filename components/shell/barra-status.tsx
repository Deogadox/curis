import Link from "next/link";
import { Fogueira, Moeda, TokenAvatar } from "@/components/ui/selos";
import { progressoNivel } from "@/lib/gamificacao";
import type { Profile } from "@/lib/tipos";

export function BarraStatus({ perfil, streak }: { perfil: Profile; streak: number }) {
  const n = progressoNivel(perfil.xp);
  return (
    <div className="flex items-center gap-3 sm:gap-5">
      <div className="flex items-center gap-1.5" title="Streak de dias seguidos">
        <Fogueira streak={streak} tamanho={30} />
        <span className="font-mono text-sm font-semibold">{streak}</span>
      </div>
      <Moeda valor={perfil.moedas} />
      <Link href="/perfil" className="flex items-center gap-2">
        <div className="hidden text-right sm:block">
          <p className="font-mono text-[11px] leading-tight text-tinta/70">
            Nv. {n.nivel} · {n.atual}/{n.necessario} XP
          </p>
          <div className="mt-0.5 h-1.5 w-28 overflow-hidden rounded-full border border-tinta bg-creme">
            <div className="h-full bg-dourado" style={{ width: `${Math.round(n.pct * 100)}%` }} />
          </div>
        </div>
        <TokenAvatar avatar={perfil.avatar} tamanho={38} />
      </Link>
    </div>
  );
}
