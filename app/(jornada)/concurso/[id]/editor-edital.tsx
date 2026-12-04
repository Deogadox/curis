"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ChevronDown, Pencil, Plus, Trash2 } from "lucide-react";
import { Botao } from "@/components/ui/botao";
import { Input } from "@/components/ui/campos";
import { Aviso } from "@/components/ui/papel";
import { cn } from "@/lib/utils";
import { alternarTopico, salvarEstrutura, type DisciplinaEdicao } from "../../meus-concursos/actions";

export function EditorEdital({
  concursoId,
  disciplinas: inicial,
  questoesPorTopico,
  acertoPorTopico,
  editarInicial,
}: {
  concursoId: string;
  disciplinas: DisciplinaEdicao[];
  questoesPorTopico: Record<string, number>;
  acertoPorTopico: Record<string, { t: number; a: number }>;
  editarInicial: boolean;
}) {
  const [editando, setEditando] = useState(editarInicial);
  const [discs, setDiscs] = useState(inicial);
  const [abertas, setAbertas] = useState<Set<number>>(new Set(inicial.map((_, i) => i)));
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, start] = useTransition();

  const upd = (i: number, p: Partial<DisciplinaEdicao>) => setDiscs((ds) => ds.map((d, j) => (j === i ? { ...d, ...p } : d)));
  const updTop = (i: number, k: number, nome: string) => upd(i, { topicos: discs[i].topicos.map((t, j) => (j === k ? { ...t, nome } : t)) });

  function marcar(i: number, k: number) {
    const t = discs[i].topicos[k];
    const novo = !t.concluido;
    upd(i, { topicos: discs[i].topicos.map((x, j) => (j === k ? { ...x, concluido: novo } : x)) });
    if (t.id && !editando) start(() => alternarTopico(t.id!, novo));
  }

  function salvar() {
    setErro(null);
    start(async () => {
      const r = await salvarEstrutura(concursoId, discs);
      if (r.erro) setErro(r.erro);
      else {
        setEditando(false);
        window.location.reload();
      }
    });
  }

  const total = discs.reduce((s, d) => s + d.topicos.length, 0);
  const pesoTotal = discs.reduce((s, d) => s + (d.num_questoes ?? 0) * d.peso, 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-xs text-tinta/60">
          {discs.length} disciplinas · {total} tópicos{pesoTotal ? ` · ${pesoTotal} pontos` : ""}
        </p>
        {editando ? (
          <div className="flex gap-2">
            <Botao variante="fantasma" tamanho="p" onClick={() => { setDiscs(inicial); setEditando(false); }}>
              Cancelar
            </Botao>
            <Botao variante="terracota" tamanho="p" onClick={salvar} disabled={pendente}>
              {pendente ? "Salvando…" : "Salvar edital"}
            </Botao>
          </div>
        ) : (
          <Botao variante="contorno" tamanho="p" onClick={() => setEditando(true)}>
            <Pencil /> Editar / corrigir
          </Botao>
        )}
      </div>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}

      {discs.map((d, i) => {
        const feitos = d.topicos.filter((t) => t.concluido).length;
        const pct = d.topicos.length ? Math.round((100 * feitos) / d.topicos.length) : 0;
        const aberta = abertas.has(i) || editando;
        return (
          <div key={d.id ?? `n${i}`} className="borda-traco bg-creme">
            {editando ? (
              <div className="grid gap-2 border-b-2 border-dashed border-tinta/20 p-4 sm:grid-cols-[1fr_90px_110px_auto]">
                <Input value={d.nome} onChange={(e) => upd(i, { nome: e.target.value })} placeholder="Disciplina" aria-label="Nome da disciplina" />
                <Input type="number" step="0.5" min="0" value={d.peso} onChange={(e) => upd(i, { peso: Number(e.target.value) })} aria-label="Peso" title="Peso" />
                <Input type="number" min="0" value={d.num_questoes ?? ""} onChange={(e) => upd(i, { num_questoes: e.target.value ? Number(e.target.value) : null })} placeholder="Nº questões" aria-label="Número de questões" />
                <Botao variante="perigo" tamanho="icone" onClick={() => setDiscs(discs.filter((_, j) => j !== i))} aria-label="Remover disciplina">
                  <Trash2 />
                </Botao>
              </div>
            ) : (
              <button
                className="flex w-full items-center gap-3 p-4 text-left"
                onClick={() => setAbertas((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; })}
              >
                <div className="min-w-0 flex-1">
                  <p className="font-titulo text-lg font-semibold">{d.nome}</p>
                  <p className="font-mono text-xs text-tinta/60">
                    peso {d.peso}{d.num_questoes ? ` · ${d.num_questoes} questões` : ""} · {feitos}/{d.topicos.length} tópicos
                  </p>
                </div>
                <div className="w-24 shrink-0 sm:w-40">
                  <div className="h-2.5 overflow-hidden rounded-full border-2 border-tinta bg-pergaminho">
                    <div className="h-full bg-musgo transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-0.5 text-right font-mono text-xs">{pct}%</p>
                </div>
                <ChevronDown className={cn("size-5 shrink-0 transition-transform", aberta && "rotate-180")} />
              </button>
            )}
            {aberta && (
              <ul className="space-y-1 px-4 pb-4">
                {d.topicos.map((t, k) => {
                  const ac = t.id ? acertoPorTopico[t.id] : undefined;
                  const nq = t.id ? questoesPorTopico[t.id] ?? 0 : 0;
                  return (
                    <li key={t.id ?? `t${k}`} className="flex items-center gap-3 border-b border-dashed border-tinta/15 py-1.5">
                      <button
                        onClick={() => marcar(i, k)}
                        className={cn("flex size-5 shrink-0 items-center justify-center rounded-[4px] border-2 border-tinta", t.concluido && "bg-musgo")}
                        aria-label={t.concluido ? "Desmarcar tópico" : "Marcar tópico como concluído"}
                      >
                        {t.concluido && (
                          <svg viewBox="0 0 12 12" className="size-3" aria-hidden>
                            <path d="M2 6 L5 9 L10 3" fill="none" stroke="#FBF7ED" strokeWidth="2" strokeLinecap="round" />
                          </svg>
                        )}
                      </button>
                      {editando ? (
                        <>
                          <Input value={t.nome} onChange={(e) => updTop(i, k, e.target.value)} className="h-8 text-sm" />
                          <button onClick={() => upd(i, { topicos: d.topicos.filter((_, j) => j !== k) })} aria-label="Remover tópico" className="text-correcao">
                            <Trash2 className="size-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <span className={cn("flex-1 text-sm", t.concluido && "text-tinta/55 line-through decoration-musgo decoration-2")}>{t.nome}</span>
                          <span className="hidden font-mono text-xs text-tinta/60 sm:inline">
                            {ac ? `${Math.round((100 * ac.a) / ac.t)}% de ${ac.t}` : ""} {nq ? `· ${nq} q.` : ""}
                          </span>
                          {t.id && (
                            <Link href={`/estudar?topico=${t.id}`} className="text-xs font-semibold text-terracota hover:underline">
                              Estudar
                            </Link>
                          )}
                        </>
                      )}
                    </li>
                  );
                })}
                {editando && (
                  <li>
                    <button onClick={() => upd(i, { topicos: [...d.topicos, { nome: "", concluido: false }] })} className="mt-2 flex items-center gap-1 text-sm font-semibold text-terracota">
                      <Plus className="size-4" /> Adicionar tópico
                    </button>
                  </li>
                )}
              </ul>
            )}
          </div>
        );
      })}
      {editando && (
        <Botao variante="contorno" onClick={() => setDiscs([...discs, { nome: "", peso: 1, num_questoes: null, topicos: [{ nome: "", concluido: false }] }])}>
          <Plus /> Adicionar disciplina
        </Botao>
      )}
    </div>
  );
}
