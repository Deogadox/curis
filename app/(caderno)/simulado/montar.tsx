"use client";

import { useState, useTransition } from "react";
import { criarSimulado } from "@/app/actions/simulado";
import { Botao } from "@/components/ui/botao";
import { Campo, Input } from "@/components/ui/campos";
import { Aviso } from "@/components/ui/papel";
import { cn } from "@/lib/utils";

type Disc = { id: string; nome: string; num_questoes: number | null; peso: number; disponiveis: number };

export function MontarSimulado({ disciplinas }: { disciplinas: Disc[] }) {
  const comQuestoes = disciplinas.filter((d) => d.disponiveis > 0);
  const [sel, setSel] = useState<string[]>(comQuestoes.map((d) => d.id));
  const totalEdital = disciplinas.reduce((s, d) => s + (d.num_questoes ?? 0), 0);
  const disponiveis = disciplinas.filter((d) => sel.includes(d.id)).reduce((s, d) => s + d.disponiveis, 0);
  const [total, setTotal] = useState(Math.min(totalEdital || 20, Math.max(1, disponiveis)));
  const [duracao, setDuracao] = useState(Math.max(10, Math.round((Math.min(totalEdital || 20, disponiveis) || 20) * 3)));
  const [titulo, setTitulo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, start] = useTransition();

  const fatores = disciplinas.filter((d) => sel.includes(d.id)).map((d) => ({ ...d, f: (d.num_questoes || 1) * d.peso }));
  const somaF = fatores.reduce((s, d) => s + d.f, 0) || 1;

  return (
    <div className="space-y-4 rounded-xl border-2 border-tinta bg-creme p-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <Campo rotulo="Nome (opcional)">
          <Input value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Simulado da semana" />
        </Campo>
        <Campo rotulo="Nº de questões" dica={`${disponiveis} disponíveis no banco`}>
          <Input type="number" min={1} max={disponiveis || 1} value={total} onChange={(e) => setTotal(Number(e.target.value))} />
        </Campo>
        <Campo rotulo="Tempo (minutos)" dica="Sugestão: 3 min por questão">
          <Input type="number" min={5} max={600} value={duracao} onChange={(e) => setDuracao(Number(e.target.value))} />
        </Campo>
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold">Disciplinas (proporção do edital)</p>
        <ul className="space-y-1.5">
          {disciplinas.map((d) => {
            const on = sel.includes(d.id);
            const f = fatores.find((x) => x.id === d.id);
            const prev = on && f ? Math.round((total * f.f) / somaF) : 0;
            return (
              <li key={d.id}>
                <label className={cn("flex items-center gap-3 rounded-lg border-2 px-3 py-2 text-sm", on ? "border-tinta/60" : "border-dashed border-tinta/25", !d.disponiveis && "opacity-50")}>
                  <input
                    type="checkbox"
                    checked={on}
                    disabled={!d.disponiveis}
                    onChange={() => setSel((s) => (on ? s.filter((x) => x !== d.id) : [...s, d.id]))}
                    className="size-4 accent-terracota"
                  />
                  <span className="flex-1">{d.nome}</span>
                  <span className="font-mono text-xs text-tinta/60">
                    edital: {d.num_questoes ?? "?"}q × peso {d.peso} · banco: {d.disponiveis} · ~{Math.min(prev, d.disponiveis)} no simulado
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </div>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      <Botao
        variante="terracota"
        disabled={pendente || !sel.length || !disponiveis}
        onClick={() =>
          start(async () => {
            const r = await criarSimulado({ titulo, total, duracaoMin: duracao, disciplinaIds: sel });
            if (r?.erro) setErro(r.erro);
          })
        }
      >
        {pendente ? "Montando…" : "Começar simulado"}
      </Botao>
    </div>
  );
}
