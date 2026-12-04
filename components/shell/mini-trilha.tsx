import Link from "next/link";

/** Mini-trilha das telas de estudo: "Português > Sintaxe > 60%". */
export function MiniTrilha({ disciplina, topico, pct, extra }: { disciplina?: string | null; topico?: string | null; pct?: number | null; extra?: string }) {
  const partes = [disciplina, topico].filter(Boolean) as string[];
  return (
    <div className="flex min-w-0 items-center gap-2 font-mono text-xs text-tinta/70">
      <Link href="/dashboard" className="shrink-0 hover:text-tinta" title="Voltar ao mapa">
        <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
          <path d="M8 1.5c-2.5 0-4.5 2-4.5 4.5 0 3.3 4.5 8.5 4.5 8.5s4.5-5.2 4.5-8.5c0-2.5-2-4.5-4.5-4.5z" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="8" cy="6" r="1.6" fill="currentColor" />
        </svg>
      </Link>
      {partes.map((p, i) => (
        <span key={i} className="flex min-w-0 items-center gap-2">
          {i > 0 && <span aria-hidden>›</span>}
          <span className="truncate">{p}</span>
        </span>
      ))}
      {pct !== undefined && pct !== null && (
        <>
          <span aria-hidden>›</span>
          <span className="font-semibold text-tinta">{pct}%</span>
        </>
      )}
      {extra && <span className="ml-1 text-tinta/50">{extra}</span>}
    </div>
  );
}
