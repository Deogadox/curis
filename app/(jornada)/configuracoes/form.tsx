"use client";

import { useState, useTransition } from "react";
import { salvarConfiguracoes } from "@/app/actions/gamificacao";
import { Botao } from "@/components/ui/botao";
import { Campo, Input, Select } from "@/components/ui/campos";
import { BANCAS } from "@/lib/tipos";

type D = { horas_dia: number; data_prova: string; banca: string; modo_foco: boolean; nickname: string };

export function FormConfig({ inicial }: { inicial: D }) {
  const [d, setD] = useState(inicial);
  const [msg, setMsg] = useState<string | null>(null);
  const [pendente, start] = useTransition();
  return (
    <form
      className="space-y-4 rounded-xl border-2 border-tinta bg-creme p-5"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await salvarConfiguracoes(d);
          setMsg(r.erro ?? "Salvo. O plano de estudos será reajustado.");
        });
      }}
    >
      <Campo rotulo="Nickname">
        <Input value={d.nickname} onChange={(e) => setD({ ...d, nickname: e.target.value })} />
      </Campo>
      <Campo rotulo={`Horas por dia: ${d.horas_dia}h`}>
        <input type="range" min={0.5} max={10} step={0.5} value={d.horas_dia} onChange={(e) => setD({ ...d, horas_dia: Number(e.target.value) })} className="w-full accent-terracota" />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="Data da prova" dica="Usada quando o concurso não tem data.">
          <Input type="date" value={d.data_prova} onChange={(e) => setD({ ...d, data_prova: e.target.value })} />
        </Campo>
        <Campo rotulo="Banca preferida">
          <Select value={d.banca} onChange={(e) => setD({ ...d, banca: e.target.value })}>
            <option value="">—</option>
            {BANCAS.map((b) => (
              <option key={b.valor} value={b.valor}>{b.nome}</option>
            ))}
          </Select>
        </Campo>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={d.modo_foco} onChange={(e) => setD({ ...d, modo_foco: e.target.checked })} className="size-4 accent-terracota" />
        Abrir as telas de estudo já em modo foco
      </label>
      <div className="flex items-center gap-3">
        <Botao disabled={pendente}>{pendente ? "Salvando…" : "Salvar ajustes"}</Botao>
        {msg && <span className="text-sm">{msg}</span>}
      </div>
    </form>
  );
}
