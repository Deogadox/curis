"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { avaliarFlashcard } from "@/app/actions/estudo";
import { Botao } from "@/components/ui/botao";
import { Carimbo } from "@/components/ui/selos";
import type { Flashcard } from "@/lib/tipos";
import { cn } from "@/lib/utils";
import { useTempoEstudo } from "./use-tempo";

export type FlashcardComFonte = Flashcard & { material_titulo?: string | null };

const NOTAS = [
  { q: 1, nome: "Errei", dica: "volta amanhã", cls: "border-correcao text-correcao" },
  { q: 3, nome: "Difícil", dica: "intervalo curto", cls: "border-terra text-terra" },
  { q: 4, nome: "Bom", dica: "próximo degrau", cls: "border-musgo text-musgo" },
  { q: 5, nome: "Fácil", dica: "pula um degrau", cls: "border-tinta text-tinta" },
];

export function SessaoFlashcards({ cards, revisao = false, topicoId = null }: { cards: FlashcardComFonte[]; revisao?: boolean; topicoId?: string | null }) {
  const [i, setI] = useState(0);
  const [virado, setVirado] = useState(false);
  const [xp, setXp] = useState(0);
  const [ultimo, setUltimo] = useState<string | null>(null);
  const [pendente, start] = useTransition();
  const fim = i >= cards.length;
  useTempoEstudo(topicoId, "flashcards", !fim);

  useEffect(() => {
    function tecla(e: KeyboardEvent) {
      if (fim) return;
      if (e.key === " ") {
        e.preventDefault();
        setVirado((v) => !v);
      }
      if (virado && ["1", "2", "3", "4"].includes(e.key)) avaliar(NOTAS[Number(e.key) - 1].q);
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [virado, i, fim]);

  function avaliar(q: number) {
    const c = cards[i];
    start(async () => {
      const r = await avaliarFlashcard({ flashcardId: c.id, qualidade: q, eraRevisao: revisao });
      setXp((x) => x + r.atividade.xpGanho);
      setUltimo(`Próxima revisão em ${r.dias} ${r.dias === 1 ? "dia" : "dias"}`);
      setVirado(false);
      setI((n) => n + 1);
    });
  }

  if (!cards.length) return null;

  if (fim) {
    return (
      <div className="py-8 text-center">
        <Carimbo cor="musgo" className="text-lg" animar>{cards.length} cartões revisados</Carimbo>
        <p className="mt-4 font-titulo text-2xl font-semibold">Baralho concluído</p>
        <p className="mt-1 text-tinta/70">+{xp} XP. Cada cartão volta no dia certo da escada 1, 3, 7, 15 e 30 dias.</p>
        <Botao asChild variante="terracota" className="mt-6">
          <Link href="/dashboard">Ver o mapa</Link>
        </Botao>
      </div>
    );
  }

  const c = cards[i];
  return (
    <div>
      <div className="mb-4 flex items-center justify-between font-mono text-xs text-tinta/70">
        <span>
          {i + 1}/{cards.length}
        </span>
        {ultimo && <span>{ultimo}</span>}
      </div>
      <button
        onClick={() => setVirado((v) => !v)}
        className="relative block min-h-64 w-full rounded-[14px_18px_12px_20px] border-2 border-tinta bg-creme p-8 text-center shadow-papel"
        style={{ backgroundImage: "repeating-linear-gradient(to bottom, transparent 0, transparent 31px, rgb(30 42 58 / .07) 31px, rgb(30 42 58 / .07) 32px)" }}
        aria-label={virado ? "Mostrar frente" : "Mostrar verso"}
      >
        <span className="absolute left-4 top-3 font-mono text-[11px] uppercase tracking-wider text-terra">{virado ? "verso" : "frente"}</span>
        <p className={cn("texto-leitura mx-auto max-w-xl", !virado && "font-titulo text-xl font-semibold")}>{virado ? c.verso : c.frente}</p>
        {virado && (c.material_titulo || c.fonte_pagina) && (
          <p className="mt-4 text-xs text-tinta/60">
            Fonte: {c.material_titulo ?? "material"}
            {c.fonte_pagina ? `, pág. ${c.fonte_pagina}` : ""}
          </p>
        )}
        {!virado && <p className="mt-6 text-xs text-tinta/50">toque ou aperte espaço para virar</p>}
      </button>
      {virado && (
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {NOTAS.map((n, k) => (
            <button key={n.q} disabled={pendente} onClick={() => avaliar(n.q)} className={cn("rounded-xl border-2 bg-creme px-3 py-2 text-center disabled:opacity-50", n.cls)}>
              <span className="block font-semibold">{n.nome}</span>
              <span className="block font-mono text-[11px] opacity-80">
                {k + 1} · {n.dica}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
