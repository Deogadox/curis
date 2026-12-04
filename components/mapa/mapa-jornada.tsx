"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AvatarForma } from "@/components/ui/selos";
import type { Avatar } from "@/lib/tipos";

export type ParadaMapa = {
  id: string;
  nome: string;
  concluido: boolean;
  tentativas: number;
  acertos: number;
  proximaRevisao: string | null; // YYYY-MM-DD
  revisaoVencida: boolean;
};

export type TerritorioMapa = {
  id: string;
  nome: string;
  peso: number;
  paradas: ParadaMapa[];
};

type Props = {
  territorios: TerritorioMapa[];
  avatar: Avatar;
  nickname: string;
  streak: number;
  revisoesHoje: number;
  melhorSimulado: number | null; // %
  totalSimulados: number;
};

const W = 400;
const COLUNAS = [78, 200, 322];
const ALTURA_LINHA = 92;
const TOPO_TERRITORIO = 74;
const BASE_TERRITORIO = 34;
const ESPACO_ENTRE = 46;
const CORES = ["#4A6741", "#8A5A2B", "#C96F3B", "#D9A441", "#1E2A3A"];

function semente(str: string) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** Contorno irregular, como se desenhado à mão, em volta de um retângulo. */
function contornoMao(x: number, y: number, w: number, h: number, rnd: () => number) {
  const pts: [number, number][] = [];
  const passos = 9;
  const j = () => (rnd() - 0.5) * 14;
  for (let i = 0; i < passos; i++) pts.push([x + (w * i) / passos + j(), y + j()]);
  for (let i = 0; i < passos; i++) pts.push([x + w + j(), y + (h * i) / passos + j()]);
  for (let i = 0; i < passos; i++) pts.push([x + w - (w * i) / passos + j(), y + h + j()]);
  for (let i = 0; i < passos; i++) pts.push([x + j(), y + h - (h * i) / passos + j()]);
  // curva suave (Catmull-Rom -> Bézier)
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[(i - 1 + pts.length) % pts.length];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    const p3 = pts[(i + 2) % pts.length];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)}, ${c2[0].toFixed(1)} ${c2[1].toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d + "Z";
}

function formatarDia(d: string | null) {
  if (!d) return "sem revisão agendada";
  return new Date(d + "T12:00:00Z").toLocaleDateString("pt-BR", { day: "2-digit", month: "short", timeZone: "UTC" });
}

export function MapaJornada({ territorios, avatar, nickname, streak, revisoesHoje, melhorSimulado, totalSimulados }: Props) {
  const [aberta, setAberta] = useState<string | null>(null);
  const caixa = useRef<HTMLDivElement>(null);

  const layout = useMemo(() => {
    let y = 150; // espaço do acampamento (fogueira)
    const terrs = territorios.map((t, ti) => {
      const rnd = semente(t.id);
      const linhas = Math.max(1, Math.ceil(t.paradas.length / 3));
      const h = TOPO_TERRITORIO + linhas * ALTURA_LINHA + BASE_TERRITORIO - ALTURA_LINHA / 2;
      const y0 = y;
      const paradas = t.paradas.map((p, i) => {
        const linha = Math.floor(i / 3);
        const col = linha % 2 === 0 ? i % 3 : 2 - (i % 3);
        return {
          ...p,
          territorio: t,
          x: COLUNAS[col] + (rnd() - 0.5) * 22,
          y: y0 + TOPO_TERRITORIO + linha * ALTURA_LINHA + (rnd() - 0.5) * 14,
        };
      });
      const decoracoes = Array.from({ length: 3 + Math.floor(rnd() * 3) }, () => ({
        tipo: rnd() > 0.55 ? "arvore" : "monte",
        x: rnd() > 0.5 ? 22 + rnd() * 18 : W - 40 + rnd() * 18,
        y: y0 + 40 + rnd() * (h - 60),
      }));
      y += h + ESPACO_ENTRE;
      return { ...t, y0, h, cor: CORES[ti % CORES.length], contorno: contornoMao(10, y0, W - 20, h, rnd), paradas, decoracoes };
    });
    const castelo = { x: W / 2, y: y + 30 };
    return { terrs, altura: y + 150, castelo };
  }, [territorios]);

  const todas = layout.terrs.flatMap((t) => t.paradas);
  const atual = todas.find((p) => !p.concluido) ?? null;
  const posToken = atual ?? (todas.length ? todas[todas.length - 1] : null);

  // caminho pontilhado que liga todas as paradas, do acampamento ao castelo
  const caminho = useMemo(() => {
    const pts: [number, number][] = [[W / 2, 112], ...todas.map((p) => [p.x, p.y] as [number, number]), [layout.castelo.x, layout.castelo.y - 34]];
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const my = (y0 + y1) / 2;
      d += Math.abs(y1 - y0) < 20 ? ` Q${(x0 + x1) / 2} ${y0 - 16}, ${x1} ${y1}` : ` C${x0} ${my}, ${x1} ${my}, ${x1} ${y1}`;
    }
    return d;
  }, [todas, layout.castelo]);

  // até onde o caminho já foi percorrido
  const indiceAtual = atual ? todas.indexOf(atual) : todas.length;

  // animação do token: começa na última posição vista e anda até a nova
  const [tokenXY, setTokenXY] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    if (!posToken) return;
    let anterior: { x: number; y: number } | null = null;
    try {
      const salvo = localStorage.getItem("curis-token");
      if (salvo) {
        const s = JSON.parse(salvo) as { id: string };
        const p = todas.find((t) => t.id === s.id);
        if (p) anterior = { x: p.x, y: p.y };
      }
    } catch {}
    setTokenXY(anterior ?? { x: posToken.x, y: posToken.y });
    const t = setTimeout(() => setTokenXY({ x: posToken.x, y: posToken.y }), 350);
    try {
      localStorage.setItem("curis-token", JSON.stringify({ id: posToken.id }));
    } catch {}
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posToken?.id]);

  // rolar até o token no primeiro carregamento
  useEffect(() => {
    if (!posToken || !caixa.current) return;
    const el = caixa.current.querySelector<HTMLElement>(`[data-parada="${posToken.id}"]`);
    if (el && posToken.y > 700) el.scrollIntoView({ block: "center", behavior: "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const fechar = (e: MouseEvent) => {
      if (caixa.current && !caixa.current.contains(e.target as Node)) setAberta(null);
    };
    document.addEventListener("click", fechar);
    return () => document.removeEventListener("click", fechar);
  }, []);

  const paradaAberta = todas.find((p) => p.id === aberta);

  if (!territorios.length) {
    return (
      <div className="borda-mao p-8 text-center">
        <p className="font-titulo text-xl">O mapa ainda está em branco</p>
        <p className="mt-2 text-sm text-tinta/70">Cadastre um edital para desenhar os territórios da sua jornada.</p>
        <Link href="/meus-concursos" className="mt-4 inline-block font-semibold text-terracota underline underline-offset-4">
          Cadastrar edital
        </Link>
      </div>
    );
  }

  return (
    <div ref={caixa} className="relative mx-auto w-full max-w-[720px]">
      <svg viewBox={`0 0 ${W} ${layout.altura}`} className="h-auto w-full select-none" role="img" aria-label="Mapa da jornada de estudos">
        <defs>
          <pattern id="hachura" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="#1E2A3A" strokeWidth="0.6" opacity="0.18" />
          </pattern>
          <filter id="traco" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="3" />
            <feDisplacementMap in="SourceGraphic" scale="2.2" />
          </filter>
        </defs>

        {/* rosa dos ventos */}
        <g transform={`translate(${W - 46} 54)`} opacity="0.75">
          <circle r="22" fill="none" stroke="#1E2A3A" strokeWidth="1.2" strokeDasharray="2 3" />
          <path d="M0 -26 L5 0 L0 26 L-5 0 Z" fill="#1E2A3A" />
          <path d="M-26 0 L0 4 L26 0 L0 -4 Z" fill="#8A5A2B" opacity="0.7" />
          <text y="-30" textAnchor="middle" fontSize="10" fontFamily="var(--font-fraunces)" fill="#1E2A3A">N</text>
        </g>

        {/* acampamento: fogueira da streak */}
        <g transform={`translate(${W / 2} 70)`}>
          <ellipse cx="0" cy="34" rx="52" ry="10" fill="#8A5A2B" opacity="0.12" />
          <path d="M-18 30 L18 22 M-18 22 L18 30" stroke="#8A5A2B" strokeWidth="5" strokeLinecap="round" />
          {streak > 0 ? (
            <g className="chama">
              <path d="M0 -26 C 9 -14, 18 -8, 15 8 C 13 18, 6 22, 0 22 C -7 22, -15 18, -15 8 C -15 -2, -7 -5, -5 -15 C -2 -10, -1 -7, 0 -26 Z" fill="#C96F3B" stroke="#1E2A3A" strokeWidth="2.5" strokeLinejoin="round" />
              <path d="M0 -6 C 4 1, 7 5, 6 11 C 5 15, 3 17, 0 17 C -3 17, -6 15, -6 11 C -6 6, -1 3, 0 -6 Z" fill="#D9A441" />
            </g>
          ) : (
            <path d="M-9 22 C -9 14, -2 13, 0 6 C 2 13, 9 14, 9 22 Z" fill="#B7AB93" stroke="#1E2A3A" strokeWidth="2" />
          )}
          <text x="-62" y="2" textAnchor="end" fontFamily="var(--font-fraunces)" fontSize="15" fontWeight="600" fill="#1E2A3A">Acampamento</text>
          <text x="-62" y="18" textAnchor="end" fontFamily="var(--font-plex-mono)" fontSize="11" fill="#8A5A2B">
            {streak > 0 ? `${streak} ${streak === 1 ? "dia" : "dias"} de fogo` : "fogueira apagada"}
          </text>
        </g>

        {/* territórios (disciplinas) */}
        {layout.terrs.map((t, ti) => (
          <g key={t.id}>
            <path d={t.contorno} fill={t.cor} fillOpacity="0.13" stroke="#1E2A3A" strokeWidth="2.4" strokeLinejoin="round" />
            <path d={t.contorno} fill="url(#hachura)" stroke="none" />
            <g transform={`translate(28 ${t.y0 + 30})`}>
              <rect x="-6" y="-17" width={Math.min(300, t.nome.length * 9.2 + 18)} height="26" rx="4" fill="#FBF7ED" stroke="#1E2A3A" strokeWidth="1.8" transform="rotate(-1.5)" />
              <text x="3" y="1" fontFamily="var(--font-fraunces)" fontWeight="700" fontSize="16" fill="#1E2A3A">
                {t.nome.length > 32 ? t.nome.slice(0, 31) + "…" : t.nome}
              </text>
            </g>
            <text x={W - 26} y={t.y0 + 34} textAnchor="end" fontFamily="var(--font-plex-mono)" fontSize="11" fill="#8A5A2B">
              {Math.round((100 * t.paradas.filter((p) => p.concluido).length) / Math.max(1, t.paradas.length))}% · peso {t.peso}
            </text>
            {t.decoracoes.map((d, i) =>
              d.tipo === "arvore" ? (
                <g key={i} transform={`translate(${d.x} ${d.y})`} opacity="0.8">
                  <path d="M0 -14 L8 2 L-8 2 Z M0 -6 L10 10 L-10 10 Z" fill="#4A6741" stroke="#1E2A3A" strokeWidth="1.5" strokeLinejoin="round" />
                  <path d="M0 10 L0 15" stroke="#1E2A3A" strokeWidth="2" />
                </g>
              ) : (
                <path key={i} d={`M${d.x - 12} ${d.y + 8} L${d.x - 2} ${d.y - 9} L${d.x + 4} ${d.y} L${d.x + 8} ${d.y - 5} L${d.x + 15} ${d.y + 8}`} fill="none" stroke="#8A5A2B" strokeWidth="1.8" strokeLinejoin="round" opacity="0.7" />
              ),
            )}
            {/* ponte de revisão entre territórios */}
            {ti < layout.terrs.length - 1 && (
              <Link href="/revisao" aria-label="Ponte de revisão">
                <g transform={`translate(0 ${t.y0 + t.h + ESPACO_ENTRE / 2})`}>
                  <path d={`M0 0 C 60 -8, 120 8, 200 0 S 340 -8, ${W} 2`} fill="none" stroke="#1E2A3A" strokeWidth="1.4" opacity="0.35" strokeDasharray="5 4" />
                  <path d={`M0 6 C 70 -2, 130 12, 200 6 S 330 0, ${W} 8`} fill="none" stroke="#1E2A3A" strokeWidth="1" opacity="0.25" />
                  <g transform={`translate(${t.paradas.length ? (t.paradas[t.paradas.length - 1].x + (layout.terrs[ti + 1].paradas[0]?.x ?? W / 2)) / 2 : W / 2} 2)`}>
                    <path d="M-26 -8 Q 0 -20 26 -8" fill="none" stroke="#8A5A2B" strokeWidth="3" />
                    <path d="M-26 6 Q 0 -6 26 6" fill="none" stroke="#8A5A2B" strokeWidth="3" />
                    {[-18, -9, 0, 9, 18].map((x) => (
                      <line key={x} x1={x} y1={-11 + Math.abs(x) / 3.2} x2={x} y2={3 + Math.abs(x) / 3.2} stroke="#1E2A3A" strokeWidth="2" />
                    ))}
                    {revisoesHoje > 0 && ti === 0 && (
                      <g transform="translate(30 -14)">
                        <circle r="9" fill="#B3402E" stroke="#1E2A3A" strokeWidth="1.5" />
                        <text y="3.5" textAnchor="middle" fontSize="10" fontFamily="var(--font-plex-mono)" fill="#FBF7ED">
                          {revisoesHoje > 99 ? "99" : revisoesHoje}
                        </text>
                      </g>
                    )}
                  </g>
                </g>
              </Link>
            )}
          </g>
        ))}

        {/* caminho: percorrido (sólido) e por percorrer (tracejado) */}
        <path d={caminho} fill="none" stroke="#1E2A3A" strokeWidth="2.6" strokeDasharray="2 7" strokeLinecap="round" opacity="0.65" />
        <defs>
          <clipPath id="percorrido">
            <rect x="0" y="0" width={W} height={todas[indiceAtual]?.y ?? layout.altura} />
          </clipPath>
        </defs>
        <path d={caminho} fill="none" stroke="#C96F3B" strokeWidth="3.4" strokeDasharray="8 6" strokeLinecap="round" clipPath="url(#percorrido)" />

        {/* paradas (tópicos) */}
        {todas.map((p) => {
          const taxa = p.tentativas ? p.acertos / p.tentativas : 0;
          const ehAtual = atual?.id === p.id;
          const circ = 2 * Math.PI * 17;
          return (
            <g
              key={p.id}
              data-parada={p.id}
              transform={`translate(${p.x} ${p.y})`}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label={`${p.nome}: ${p.concluido ? "concluído" : "pendente"}`}
              onMouseEnter={() => window.matchMedia("(hover: hover)").matches && setAberta(p.id)}
              onClick={(e) => {
                e.stopPropagation();
                setAberta((a) => (a === p.id ? null : p.id));
              }}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setAberta(p.id)}
            >
              <circle r="24" fill="transparent" />
              {ehAtual && <circle r="22" fill="none" stroke="#D9A441" strokeWidth="3" strokeDasharray="4 3" />}
              <circle r="14" fill={p.concluido ? "#4A6741" : "#FBF7ED"} stroke="#1E2A3A" strokeWidth="2.4" strokeDasharray={p.concluido || p.tentativas ? undefined : "3 2.5"} />
              {p.tentativas > 0 && (
                <circle
                  r="17"
                  fill="none"
                  stroke={taxa >= 0.7 ? "#4A6741" : taxa >= 0.5 ? "#D9A441" : "#B3402E"}
                  strokeWidth="3"
                  strokeDasharray={`${circ * taxa} ${circ}`}
                  transform="rotate(-90)"
                  strokeLinecap="round"
                />
              )}
              {p.concluido ? (
                <path d="M-6 0 L-2 5 L7 -5" fill="none" stroke="#FBF7ED" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              ) : (
                <text y="4" textAnchor="middle" fontFamily="var(--font-plex-mono)" fontSize="10" fill="#1E2A3A">
                  {p.tentativas ? `${Math.round(taxa * 100)}` : "·"}
                </text>
              )}
              {p.revisaoVencida && <circle cx="12" cy="-12" r="5" fill="#B3402E" stroke="#FBF7ED" strokeWidth="1.5" />}
              <text y="32" textAnchor="middle" fontFamily="var(--font-sora)" fontSize="9.5" fill="#1E2A3A" opacity="0.85">
                {p.nome.length > 22 ? p.nome.slice(0, 21) + "…" : p.nome}
              </text>
            </g>
          );
        })}

        {/* castelo do simulado (chefe final) */}
        <Link href="/simulado" aria-label="Castelo do simulado">
          <g transform={`translate(${layout.castelo.x} ${layout.castelo.y})`}>
            <ellipse cx="0" cy="58" rx="90" ry="12" fill="#8A5A2B" opacity="0.15" />
            <path d="M-56 56 L-56 -4 L-64 -4 L-64 -22 L-54 -22 L-54 -14 L-46 -14 L-46 -22 L-36 -22 L-36 -4 L-30 -4 L-30 -30 L-38 -30 L-38 -48 L-28 -48 L-28 -40 L-20 -40 L-20 -48 L-10 -48 L-10 -40 L-2 -40 L-2 -48 L10 -48 L10 -40 L18 -40 L18 -48 L28 -48 L28 -40 L38 -40 L38 -30 L30 -30 L30 -4 L36 -4 L36 -22 L46 -22 L46 -14 L54 -14 L54 -22 L64 -22 L64 -4 L56 -4 L56 56 Z" fill="#FBF7ED" stroke="#1E2A3A" strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M-12 56 L-12 26 Q 0 12 12 26 L12 56" fill="#8A5A2B" stroke="#1E2A3A" strokeWidth="2.4" />
            <path d="M0 -48 L0 -76" stroke="#1E2A3A" strokeWidth="2.4" />
            <path d="M0 -76 L22 -69 L0 -62 Z" fill="#B3402E" stroke="#1E2A3A" strokeWidth="2" strokeLinejoin="round" />
            <rect x="-44" y="10" width="10" height="14" rx="5" fill="#1E2A3A" opacity="0.7" />
            <rect x="34" y="10" width="10" height="14" rx="5" fill="#1E2A3A" opacity="0.7" />
            <text y="84" textAnchor="middle" fontFamily="var(--font-fraunces)" fontWeight="700" fontSize="17" fill="#1E2A3A">
              Castelo do Simulado
            </text>
            <text y="101" textAnchor="middle" fontFamily="var(--font-plex-mono)" fontSize="11" fill="#8A5A2B">
              {totalSimulados ? `${totalSimulados} feito(s) · melhor ${melhorSimulado ?? 0}%` : "nenhum simulado ainda"}
            </text>
          </g>
        </Link>

        {/* token do avatar */}
        {tokenXY && (
          <g aria-label={nickname} style={{ transform: `translate(${tokenXY.x}px, ${tokenXY.y - 38}px)`, transition: "transform 1.1s cubic-bezier(.5,0,.3,1)" }} pointerEvents="none">
            <path d="M0 26 L-7 12 L7 12 Z" fill="#1E2A3A" />
            <g transform="scale(0.62)">
              <AvatarForma avatar={avatar} />
            </g>
          </g>
        )}
      </svg>

      {/* cartão da parada */}
      {paradaAberta && (
        <div
          className="absolute z-20 w-64 -translate-x-1/2 bg-creme p-4 text-sm shadow-papel borda-traco"
          style={{
            left: `${Math.min(80, Math.max(20, (paradaAberta.x / W) * 100))}%`,
            top: `${((paradaAberta.y + 30) / layout.altura) * 100}%`,
          }}
          onClick={(e) => e.stopPropagation()}
          onMouseLeave={() => window.matchMedia("(hover: hover)").matches && setAberta(null)}
        >
          <p className="font-mono text-[11px] uppercase tracking-wider text-terra">{paradaAberta.territorio.nome}</p>
          <p className="mt-0.5 font-titulo text-base font-semibold leading-snug">{paradaAberta.nome}</p>
          <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-xs">
            <dt className="text-tinta/60">Acerto</dt>
            <dd className="text-right">{paradaAberta.tentativas ? `${Math.round((100 * paradaAberta.acertos) / paradaAberta.tentativas)}% (${paradaAberta.tentativas})` : "—"}</dd>
            <dt className="text-tinta/60">Próx. revisão</dt>
            <dd className={`text-right ${paradaAberta.revisaoVencida ? "text-correcao font-semibold" : ""}`}>
              {paradaAberta.revisaoVencida ? "hoje" : formatarDia(paradaAberta.proximaRevisao)}
            </dd>
            <dt className="text-tinta/60">Status</dt>
            <dd className="text-right">{paradaAberta.concluido ? "concluído" : "em aberto"}</dd>
          </dl>
          <Link
            href={`/estudar?topico=${paradaAberta.id}`}
            className="mt-3 flex h-9 items-center justify-center rounded-[10px_13px_9px_12px] border-2 border-tinta bg-terracota font-semibold text-creme shadow-papel"
          >
            Estudar agora
          </Link>
        </div>
      )}
    </div>
  );
}
