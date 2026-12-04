// Gráficos em SVG desenhados à mão (sem biblioteca), no estilo caderno.

export function BarrasDias({ dados, rotulo }: { dados: { dia: string; valor: number; extra?: number }[]; rotulo: string }) {
  const W = 320;
  const H = 120;
  const max = Math.max(1, ...dados.map((d) => d.valor));
  const bw = W / dados.length;
  return (
    <svg viewBox={`0 0 ${W} ${H + 22}`} className="h-auto w-full" role="img" aria-label={rotulo}>
      <line x1="0" y1={H} x2={W} y2={H} stroke="#1E2A3A" strokeWidth="1.5" />
      {dados.map((d, i) => {
        const h = (d.valor / max) * (H - 14);
        const hc = d.extra !== undefined ? (d.extra / max) * (H - 14) : 0;
        return (
          <g key={d.dia}>
            <title>{`${d.dia}: ${d.valor}${d.extra !== undefined ? ` (${d.extra} certas)` : ""}`}</title>
            {d.valor > 0 && <rect x={i * bw + bw * 0.18} y={H - h} width={bw * 0.64} height={h} fill="#FBF7ED" stroke="#1E2A3A" strokeWidth="1.5" rx="2" />}
            {hc > 0 && <rect x={i * bw + bw * 0.18} y={H - hc} width={bw * 0.64} height={hc} fill="#4A6741" rx="2" />}
            {d.valor > 0 && (
              <text x={i * bw + bw / 2} y={H - h - 4} textAnchor="middle" fontSize="9" fontFamily="var(--font-plex-mono)" fill="#1E2A3A">
                {d.valor}
              </text>
            )}
            {(i % 2 === 0 || dados.length <= 7) && (
              <text x={i * bw + bw / 2} y={H + 14} textAnchor="middle" fontSize="8.5" fontFamily="var(--font-plex-mono)" fill="#3C4A5C">
                {d.dia.slice(8, 10)}/{d.dia.slice(5, 7)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function LinhaEvolucao({ pontos, rotulo }: { pontos: { rotulo: string; valor: number | null }[]; rotulo: string }) {
  const W = 320;
  const H = 120;
  const validos = pontos.map((p, i) => ({ ...p, i })).filter((p) => p.valor !== null) as { rotulo: string; valor: number; i: number }[];
  const x = (i: number) => 14 + (i * (W - 28)) / Math.max(1, pontos.length - 1);
  const y = (v: number) => H - 8 - (v / 100) * (H - 20);
  const d = validos.map((p, k) => `${k ? "L" : "M"}${x(p.i).toFixed(1)} ${y(p.valor).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H + 20}`} className="h-auto w-full" role="img" aria-label={rotulo}>
      {[0, 50, 70, 100].map((v) => (
        <g key={v}>
          <line x1="10" x2={W - 4} y1={y(v)} y2={y(v)} stroke="#1E2A3A" strokeOpacity={v === 70 ? 0.35 : 0.12} strokeDasharray={v === 70 ? "4 3" : undefined} />
          <text x="0" y={y(v) + 3} fontSize="8" fontFamily="var(--font-plex-mono)" fill="#3C4A5C">{v}</text>
        </g>
      ))}
      {validos.length > 1 && <path d={d} fill="none" stroke="#C96F3B" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />}
      {validos.map((p) => (
        <g key={p.i}>
          <title>{`${p.rotulo}: ${p.valor}%`}</title>
          <circle cx={x(p.i)} cy={y(p.valor)} r="3.6" fill="#FBF7ED" stroke="#1E2A3A" strokeWidth="1.8" />
        </g>
      ))}
      {pontos.map((p, i) => (
        <text key={i} x={x(i)} y={H + 14} textAnchor="middle" fontSize="8.5" fontFamily="var(--font-plex-mono)" fill="#3C4A5C">
          {p.rotulo}
        </text>
      ))}
      {validos.length === 0 && (
        <text x={W / 2} y={H / 2} textAnchor="middle" fontSize="11" fill="#3C4A5C">sem dados ainda</text>
      )}
    </svg>
  );
}

export function BarrasDisciplina({ itens }: { itens: { nome: string; acertos: number; tentativas: number }[] }) {
  return (
    <ul className="space-y-2.5">
      {itens.map((d) => {
        const p = d.tentativas ? Math.round((100 * d.acertos) / d.tentativas) : null;
        return (
          <li key={d.nome}>
            <div className="flex justify-between gap-2 text-sm">
              <span className="truncate">{d.nome}</span>
              <span className="shrink-0 font-mono text-xs">{p === null ? "—" : `${p}% · ${d.tentativas}q`}</span>
            </div>
            <div className="mt-1 h-2.5 overflow-hidden rounded-full border-2 border-tinta bg-creme">
              <div className={`h-full ${p === null ? "" : p >= 70 ? "bg-musgo" : p >= 50 ? "bg-dourado" : "bg-correcao"}`} style={{ width: `${p ?? 0}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
