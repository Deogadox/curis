"use client";

import { useState, useTransition } from "react";
import { Botao } from "@/components/ui/botao";
import { Campo, Input, Select } from "@/components/ui/campos";
import { BANCAS } from "@/lib/tipos";
import { salvarDadosConcurso } from "../../meus-concursos/actions";

type Dados = { id: string; nome: string; orgao: string; cargo: string; banca: string; data_prova: string; salario: string; vagas: string };

export function DadosConcurso({ concurso }: { concurso: Dados }) {
  const [d, setD] = useState(concurso);
  const [ok, setOk] = useState(false);
  const [pendente, start] = useTransition();
  const set = (k: keyof Dados) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setOk(false);
    setD({ ...d, [k]: e.target.value });
  };
  const bancaConhecida = BANCAS.some((b) => b.valor === d.banca);
  return (
    <form
      className="borda-traco grid gap-4 bg-creme p-5 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          await salvarDadosConcurso(d.id, d);
          setOk(true);
        });
      }}
    >
      <Campo rotulo="Nome" className="sm:col-span-2">
        <Input value={d.nome} onChange={set("nome")} />
      </Campo>
      <Campo rotulo="Órgão">
        <Input value={d.orgao} onChange={set("orgao")} />
      </Campo>
      <Campo rotulo="Cargo">
        <Input value={d.cargo} onChange={set("cargo")} />
      </Campo>
      <Campo rotulo="Banca">
        <Select value={d.banca} onChange={set("banca")}>
          <option value="">A definir</option>
          {!bancaConhecida && d.banca && <option value={d.banca}>{d.banca}</option>}
          {BANCAS.map((b) => (
            <option key={b.valor} value={b.valor}>
              {b.nome}
            </option>
          ))}
        </Select>
      </Campo>
      <Campo rotulo="Data da prova">
        <Input type="date" value={d.data_prova} onChange={set("data_prova")} />
      </Campo>
      <Campo rotulo="Salário">
        <Input value={d.salario} onChange={set("salario")} />
      </Campo>
      <Campo rotulo="Vagas">
        <Input value={d.vagas} onChange={set("vagas")} />
      </Campo>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Botao disabled={pendente}>{pendente ? "Salvando…" : "Salvar dados"}</Botao>
        {ok && <span className="text-sm text-musgo">Salvo.</span>}
      </div>
    </form>
  );
}
