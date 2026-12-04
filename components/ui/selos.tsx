import { cn } from "@/lib/utils";
import type { Avatar } from "@/lib/tipos";

/** Selo redondo com borda dupla (conquistas). */
export function Selo({
  simbolo,
  nome,
  bloqueado,
  cor = "#D9A441",
  tamanho = 84,
  className,
}: {
  simbolo: string;
  nome?: string;
  bloqueado?: boolean;
  cor?: string;
  tamanho?: number;
  className?: string;
}) {
  const c = bloqueado ? "#B7AB93" : cor;
  const id = `arco-${simbolo}-${tamanho}`.replace(/\W/g, "");
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 100 100" className={cn(bloqueado && "opacity-60", className)} role="img" aria-label={nome ?? simbolo}>
      <defs>
        <path id={id} d="M 50 50 m -33 0 a 33 33 0 1 1 66 0" />
      </defs>
      {/* serrilhado */}
      <g fill={c} stroke="#1E2A3A" strokeWidth="2">
        <path d={Array.from({ length: 24 }, (_, i) => {
          const a1 = (i / 24) * Math.PI * 2;
          const a2 = ((i + 0.5) / 24) * Math.PI * 2;
          return `${i === 0 ? "M" : "L"}${50 + 47 * Math.cos(a1)} ${50 + 47 * Math.sin(a1)} L${50 + 42 * Math.cos(a2)} ${50 + 42 * Math.sin(a2)}`;
        }).join(" ") + "Z"} />
      </g>
      <circle cx="50" cy="50" r="38" fill="#FBF7ED" stroke="#1E2A3A" strokeWidth="2.5" />
      <circle cx="50" cy="50" r="33" fill="none" stroke={bloqueado ? "#B7AB93" : "#1E2A3A"} strokeWidth="1.2" strokeDasharray="2 2.5" />
      {nome && (
        <text fontSize="8.5" fontFamily="var(--font-plex-mono)" fill="#1E2A3A" letterSpacing="1">
          <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
            {nome.toUpperCase().slice(0, 22)}
          </textPath>
        </text>
      )}
      <text x="50" y="62" textAnchor="middle" fontFamily="var(--font-fraunces)" fontWeight="700" fontSize={simbolo.length > 1 ? 24 : 30} fill={bloqueado ? "#9C9078" : "#8A5A2B"}>
        {bloqueado ? "?" : simbolo}
      </text>
    </svg>
  );
}

/** Carimbo inclinado ("+10 XP", "CONCLUÍDO"...). */
export function Carimbo({ children, cor = "terracota", className, animar }: { children: React.ReactNode; cor?: "terracota" | "musgo" | "correcao" | "dourado" | "tinta"; className?: string; animar?: boolean }) {
  const cores = { terracota: "text-terracota", musgo: "text-musgo", correcao: "text-correcao", dourado: "text-terra", tinta: "text-tinta" };
  return (
    <span className={cn("carimbo inline-block -rotate-[8deg] px-2 py-0.5 text-xs font-bold", cores[cor], animar && "animar-carimbo", className)}>
      {children}
    </span>
  );
}

export function Moeda({ valor, className }: { valor: number | string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 font-mono text-sm font-semibold", className)}>
      <svg viewBox="0 0 20 20" className="size-4" aria-hidden>
        <circle cx="10" cy="10" r="8.5" fill="#D9A441" stroke="#1E2A3A" strokeWidth="1.6" />
        <circle cx="10" cy="10" r="5.5" fill="none" stroke="#8A5A2B" strokeWidth="1.2" />
        <path d="M10 6.5v7" stroke="#8A5A2B" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
      {valor}
    </span>
  );
}

export function SeloXP({ valor, className }: { valor: number | string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border-2 border-tinta bg-dourado px-2 py-0.5 font-mono text-xs font-semibold text-tinta", className)}>
      {valor} XP
    </span>
  );
}

/** Fogueira/tocha da streak. Apagada quando streak = 0. */
export function Fogueira({ streak, tamanho = 40, className }: { streak: number; tamanho?: number; className?: string }) {
  const acesa = streak > 0;
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 48 48" className={className} role="img" aria-label={acesa ? `Fogueira acesa: ${streak} dias` : "Fogueira apagada"}>
      <path d="M8 42 L40 34 M8 34 L40 42" stroke="#8A5A2B" strokeWidth="4" strokeLinecap="round" />
      {acesa ? (
        <g className="chama">
          <path d="M24 6 C 30 14, 36 18, 34 28 C 33 34, 28 37, 24 37 C 19 37, 14 34, 14 28 C 14 22, 19 20, 20 13 C 22 16, 23 18, 24 6 Z" fill="#C96F3B" stroke="#1E2A3A" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M24 18 C 27 23, 29 26, 28 30 C 27.5 33, 26 34, 24 34 C 22 34, 20 32.5, 20 30 C 20 27, 23 25, 24 18 Z" fill="#D9A441" />
        </g>
      ) : (
        <path d="M18 36 C 18 31, 22 30, 24 26 C 26 30, 30 31, 30 36 Z" fill="#B7AB93" stroke="#1E2A3A" strokeWidth="2" strokeLinejoin="round" />
      )}
    </svg>
  );
}

const SIMBOLOS: Record<Avatar["simbolo"], string> = {
  pena: "M-6 8 C -2 0, 4 -8, 9 -10 C 8 -4, 3 4, -4 9 M -6 8 L -9 11",
  livro: "M-9 -6 L0 -3 L9 -6 L9 8 L0 11 L-9 8 Z M0 -3 L0 11",
  chave: "M-8 -3 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M0 -3 L10 -3 M6 -3 L6 1 M9 -3 L9 0",
  coroa: "M-9 6 L-9 -5 L-4 0 L0 -8 L4 0 L9 -5 L9 6 Z",
  lampiao: "M-5 -8 L5 -8 L7 6 L-7 6 Z M-3 -11 L3 -11 M0 -4 L0 3",
  bussola: "M0 -10 a10 10 0 1 0 0.01 0 M0 -7 L3 0 L0 7 L-3 0 Z",
};

/** Token do avatar: aparece no mapa e no perfil. */
export function TokenAvatar({ avatar, tamanho = 56, className }: { avatar: Avatar; tamanho?: number; className?: string }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="-30 -30 60 60" className={className} role="img" aria-label="Seu avatar">
      <AvatarForma avatar={avatar} />
    </svg>
  );
}

export function AvatarForma({ avatar }: { avatar: Avatar }) {
  const moldura = avatar.moldura === "ouro" ? "#D9A441" : "#1E2A3A";
  const forma = (r: number) => {
    switch (avatar.forma) {
      case "circulo":
        return <circle r={r} />;
      case "losango":
        return <path d={`M0 ${-r} L${r} 0 L0 ${r} L${-r} 0 Z`} />;
      case "estrela":
        return (
          <path
            d={Array.from({ length: 10 }, (_, i) => {
              const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
              const rr = i % 2 ? r * 0.62 : r;
              return `${i ? "L" : "M"}${(rr * Math.cos(a)).toFixed(1)} ${(rr * Math.sin(a)).toFixed(1)}`;
            }).join(" ") + "Z"}
          />
        );
      default:
        return <path d={`M${-r * 0.85} ${-r * 0.8} L${r * 0.85} ${-r * 0.8} L${r * 0.85} ${r * 0.1} C ${r * 0.85} ${r * 0.6}, ${r * 0.3} ${r * 0.85}, 0 ${r} C ${-r * 0.3} ${r * 0.85}, ${-r * 0.85} ${r * 0.6}, ${-r * 0.85} ${r * 0.1} Z`} />;
    }
  };
  return (
    <g>
      <g fill={avatar.cor} stroke={moldura} strokeWidth={avatar.moldura === "simples" ? 2.5 : 3.5} strokeLinejoin="round">
        {forma(24)}
      </g>
      {avatar.moldura !== "simples" && (
        <g fill="none" stroke={moldura} strokeWidth="1.3" strokeDasharray={avatar.moldura === "dupla" ? "0" : "3 2"}>
          {forma(19)}
        </g>
      )}
      <path d={SIMBOLOS[avatar.simbolo] ?? SIMBOLOS.pena} fill="none" stroke="#FBF7ED" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}
