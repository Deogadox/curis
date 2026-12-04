"use client";

import { useState, useTransition } from "react";
import { comprarItem, salvarAvatar } from "@/app/actions/gamificacao";
import { EditorAvatar } from "@/components/perfil/editor-avatar";
import { Botao } from "@/components/ui/botao";
import { Select } from "@/components/ui/campos";
import { Carimbo, Moeda } from "@/components/ui/selos";
import type { ItemLoja } from "@/lib/gamificacao";
import type { Avatar } from "@/lib/tipos";

export function EditarAvatar(p: { avatar: Avatar; titulo: string | null; tema: string; simbolos: string[]; cores: string[]; molduras: string[]; titulos: string[]; temas: string[] }) {
  const [avatar, setAvatar] = useState(p.avatar);
  const [titulo, setTitulo] = useState(p.titulo ?? "");
  const [tema, setTema] = useState(p.tema);
  const [ok, setOk] = useState(false);
  const [pendente, start] = useTransition();
  return (
    <div className="space-y-4 rounded-xl border-2 border-tinta bg-creme p-5">
      <EditorAvatar valor={avatar} onChange={(a) => { setAvatar(a); setOk(false); }} simbolos={p.simbolos} cores={p.cores} molduras={p.molduras} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold">
          Título
          <Select className="mt-1" value={titulo} onChange={(e) => setTitulo(e.target.value)}>
            <option value="">Sem título</option>
            {p.titulos.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </Select>
        </label>
        <label className="text-sm font-semibold">
          Tema
          <Select className="mt-1" value={tema} onChange={(e) => setTema(e.target.value)}>
            {p.temas.map((t) => (
              <option key={t} value={t}>{t === "pergaminho" ? "Pergaminho (padrão)" : t === "noturno" ? "Vigília noturna" : t}</option>
            ))}
          </Select>
        </label>
      </div>
      <div className="flex items-center gap-3">
        <Botao disabled={pendente} onClick={() => start(async () => { await salvarAvatar(avatar, titulo || null, tema); setOk(true); })}>
          {pendente ? "Salvando…" : "Salvar"}
        </Botao>
        {ok && <span className="text-sm text-musgo">Token atualizado no mapa.</span>}
      </div>
    </div>
  );
}

export function Loja({ itens, moedas }: { itens: (ItemLoja & { comprado: boolean })[]; moedas: number }) {
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, start] = useTransition();
  return (
    <div>
      {erro && <p className="mb-2 text-sm text-correcao">{erro}</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {itens.map((i) => (
          <div key={i.codigo} className="relative flex items-center justify-between gap-3 rounded-xl border-2 border-dashed border-tinta/35 bg-creme px-4 py-3">
            <div className="flex items-center gap-3">
              {i.tipo === "cor" && <span className="size-6 rounded-full border-2 border-tinta" style={{ background: i.valor }} />}
              <span className="text-sm font-semibold">{i.nome}</span>
            </div>
            {i.comprado ? (
              <Carimbo cor="musgo">seu</Carimbo>
            ) : (
              <button
                disabled={pendente || moedas < i.preco}
                onClick={() => start(async () => { const r = await comprarItem(i.codigo); setErro(r.erro ?? null); })}
                className="flex items-center gap-1 rounded-lg border-2 border-tinta px-2 py-1 text-xs font-semibold disabled:opacity-40"
              >
                <Moeda valor={i.preco} />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
