"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Pause, Play } from "lucide-react";
import { finalizarSimulado, salvarProgressoSimulado } from "@/app/actions/simulado";
import { Botao } from "@/components/ui/botao";
import type { Alternativa } from "@/lib/tipos";
import { cn } from "@/lib/utils";

type Q = { id: string; enunciado: string; alternativas: Alternativa[]; banca: string; disciplina: string };

function relogio(s: number) {
  const t = Math.max(0, Math.floor(s));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const ss = t % 60;
  return `${h ? `${h}:` : ""}${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

export function ExecutarSimulado({
  simulado,
  questoes,
}: {
  simulado: { id: string; titulo: string; duracaoMin: number; tempoGasto: number; respostas: Record<string, string>; pausado: boolean };
  questoes: Q[];
}) {
  const [respostas, setRespostas] = useState<Record<string, string>>(simulado.respostas ?? {});
  const [atual, setAtual] = useState(0);
  const [gasto, setGasto] = useState(simulado.tempoGasto);
  const [pausado, setPausado] = useState(simulado.pausado);
  const [confirmando, setConfirmando] = useState(false);
  const [pendente, start] = useTransition();
  const ref = useRef({ respostas, gasto });
  ref.current = { respostas, gasto };
  const limite = simulado.duracaoMin * 60;
  const restante = limite - gasto;

  const finalizar = useCallback(() => {
    start(() => finalizarSimulado(simulado.id, ref.current.respostas, ref.current.gasto));
  }, [simulado.id]);

  useEffect(() => {
    if (pausado || pendente) return;
    const t = setInterval(() => setGasto((g) => g + 1), 1000);
    return () => clearInterval(t);
  }, [pausado, pendente]);

  useEffect(() => {
    if (restante <= 0 && !pendente) finalizar();
  }, [restante, pendente, finalizar]);

  // salva o progresso a cada 30 s e ao sair
  useEffect(() => {
    const t = setInterval(() => salvarProgressoSimulado(simulado.id, ref.current.respostas, ref.current.gasto, false), 30000);
    const sair = () => salvarProgressoSimulado(simulado.id, ref.current.respostas, ref.current.gasto, true);
    window.addEventListener("pagehide", sair);
    return () => {
      clearInterval(t);
      window.removeEventListener("pagehide", sair);
    };
  }, [simulado.id]);

  function pausar() {
    const novo = !pausado;
    setPausado(novo);
    salvarProgressoSimulado(simulado.id, respostas, gasto, novo);
  }

  const q = questoes[atual];
  const respondidas = Object.keys(respostas).filter((k) => questoes.some((x) => x.id === k)).length;
  const cebraspe = q?.banca === "CEBRASPE";

  return (
    <div className="pb-24">
      <div className="sticky top-0 z-30 -mx-4 mb-6 flex items-center justify-between gap-3 border-b-2 border-tinta/15 bg-creme/95 px-4 py-2">
        <span className="truncate font-mono text-xs text-tinta/70">
          {simulado.titulo} · {respondidas}/{questoes.length}
        </span>
        <div className="flex items-center gap-2">
          <span className={cn("font-mono text-lg font-semibold tabular-nums", restante < 300 && "text-correcao")} aria-live="polite">
            {relogio(restante)}
          </span>
          <Botao tamanho="icone" variante="contorno" onClick={pausar} aria-label={pausado ? "Retomar" : "Pausar"}>
            {pausado ? <Play /> : <Pause />}
          </Botao>
        </div>
      </div>

      {pausado ? (
        <div className="py-20 text-center">
          <p className="font-titulo text-2xl font-semibold">Simulado pausado</p>
          <p className="mt-1 text-sm text-tinta/70">O cronômetro está parado e seu progresso foi salvo. Pode fechar e voltar depois.</p>
          <Botao className="mt-6" variante="terracota" onClick={pausar}>
            <Play /> Retomar
          </Botao>
        </div>
      ) : (
        q && (
          <article className="pautado">
            <p className="mb-2 font-mono text-xs text-tinta/60">
              Questão {atual + 1} de {questoes.length} · {q.disciplina}
            </p>
            <p className="texto-leitura whitespace-pre-line">{q.enunciado}</p>
            <div className={cn("mt-4", cebraspe ? "flex gap-3" : "space-y-2")}>
              {q.alternativas.map((a) => {
                const sel = respostas[q.id] === a.letra;
                return (
                  <button
                    key={a.letra}
                    onClick={() => setRespostas((r) => ({ ...r, [q.id]: a.letra }))}
                    className={cn(
                      "flex items-start gap-3 rounded-[10px_13px_9px_12px] border-2 bg-creme px-3 py-2.5 text-left",
                      cebraspe ? "flex-1 justify-center" : "w-full",
                      sel ? "border-tinta bg-pergaminho" : "border-tinta/25 hover:border-tinta/60",
                    )}
                  >
                    <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full border-2 font-mono text-sm font-semibold", sel ? "border-tinta bg-tinta text-creme" : "border-tinta/50")}>{a.letra}</span>
                    <span className="pt-0.5">{cebraspe ? (a.letra === "C" ? "Certo" : "Errado") : a.texto}</span>
                  </button>
                );
              })}
            </div>
          </article>
        )
      )}

      {!pausado && (
        <>
          <div className="mt-6 flex justify-between">
            <Botao variante="contorno" disabled={atual === 0} onClick={() => setAtual(atual - 1)}>Anterior</Botao>
            {atual < questoes.length - 1 ? (
              <Botao onClick={() => setAtual(atual + 1)}>Próxima</Botao>
            ) : (
              <Botao variante="terracota" onClick={() => setConfirmando(true)}>Entregar prova</Botao>
            )}
          </div>
          <nav className="mt-8 flex flex-wrap gap-1.5" aria-label="Ir para questão">
            {questoes.map((x, i) => (
              <button
                key={x.id}
                onClick={() => setAtual(i)}
                className={cn("size-8 rounded-md border-2 font-mono text-xs", i === atual ? "border-tinta bg-tinta text-creme" : respostas[x.id] ? "border-tinta/60 bg-pergaminho" : "border-dashed border-tinta/30")}
              >
                {i + 1}
              </button>
            ))}
          </nav>
          <div className="mt-6">
            <Botao variante="fantasma" tamanho="p" onClick={() => setConfirmando(true)}>Entregar agora</Botao>
          </div>
        </>
      )}

      {confirmando && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-tinta/40 p-4" onClick={() => setConfirmando(false)}>
          <div className="w-full max-w-sm rounded-xl border-2 border-tinta bg-creme p-6 shadow-papel" onClick={(e) => e.stopPropagation()}>
            <p className="font-titulo text-xl font-semibold">Entregar a prova?</p>
            <p className="mt-1 text-sm text-tinta/70">
              {respondidas} de {questoes.length} respondidas.{respondidas < questoes.length ? " As em branco contam como erro." : ""}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Botao variante="fantasma" onClick={() => setConfirmando(false)}>Voltar</Botao>
              <Botao variante="terracota" disabled={pendente} onClick={finalizar}>{pendente ? "Corrigindo…" : "Entregar"}</Botao>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
