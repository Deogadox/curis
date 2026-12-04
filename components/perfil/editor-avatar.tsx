"use client";

import { TokenAvatar } from "@/components/ui/selos";
import type { Avatar } from "@/lib/tipos";
import { cn } from "@/lib/utils";

const FORMAS: { v: Avatar["forma"]; n: string }[] = [
  { v: "escudo", n: "Escudo" },
  { v: "circulo", n: "Medalha" },
  { v: "losango", n: "Losango" },
  { v: "estrela", n: "Estrela" },
];
const NOMES_SIMBOLO: Record<string, string> = { pena: "Pena", livro: "Livro", chave: "Chave", coroa: "Coroa", lampiao: "Lampião", bussola: "Bússola" };
const NOMES_MOLDURA: Record<string, string> = { simples: "Simples", dupla: "Dupla", ouro: "Ouro" };

export function EditorAvatar({
  valor,
  onChange,
  simbolos,
  cores,
  molduras,
}: {
  valor: Avatar;
  onChange: (a: Avatar) => void;
  simbolos: string[];
  cores: string[];
  molduras: string[];
}) {
  const set = (p: Partial<Avatar>) => onChange({ ...valor, ...p });
  const opcao = (sel: boolean) => cn("rounded-lg border-2 px-3 py-1.5 text-sm", sel ? "border-tinta bg-creme shadow-papel font-semibold" : "border-dashed border-tinta/30");
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
      <div className="borda-mao flex size-36 shrink-0 items-center justify-center bg-pergaminho">
        <TokenAvatar avatar={valor} tamanho={104} />
      </div>
      <div className="w-full space-y-3">
        <div>
          <p className="mb-1 text-sm font-semibold">Forma</p>
          <div className="flex flex-wrap gap-2">
            {FORMAS.map((f) => (
              <button type="button" key={f.v} className={opcao(valor.forma === f.v)} onClick={() => set({ forma: f.v })}>
                {f.n}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1 text-sm font-semibold">Símbolo</p>
          <div className="flex flex-wrap gap-2">
            {simbolos.map((s) => (
              <button type="button" key={s} className={opcao(valor.simbolo === s)} onClick={() => set({ simbolo: s as Avatar["simbolo"] })}>
                {NOMES_SIMBOLO[s] ?? s}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1 text-sm font-semibold">Tinta</p>
          <div className="flex flex-wrap gap-2">
            {cores.map((c) => (
              <button
                type="button"
                key={c}
                aria-label={`Cor ${c}`}
                className={cn("size-8 rounded-full border-2", valor.cor === c ? "border-tinta ring-2 ring-dourado ring-offset-2 ring-offset-creme" : "border-tinta/40")}
                style={{ background: c }}
                onClick={() => set({ cor: c })}
              />
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1 text-sm font-semibold">Moldura</p>
          <div className="flex flex-wrap gap-2">
            {molduras.map((m) => (
              <button type="button" key={m} className={opcao(valor.moldura === m)} onClick={() => set({ moldura: m as Avatar["moldura"] })}>
                {NOMES_MOLDURA[m] ?? m}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
