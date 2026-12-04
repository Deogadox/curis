"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { gerarFlashcardsAction } from "@/app/actions/estudo";
import { Botao } from "@/components/ui/botao";
import { Input, Select } from "@/components/ui/campos";
import { Aviso } from "@/components/ui/papel";

type Disc = { id: string; nome: string; topicos: { id: string; nome: string }[] };

export function GeradorFlashcards({ disciplinas, ia, inicial }: { disciplinas: Disc[]; ia: boolean; inicial?: { disciplina?: string; topico?: string } }) {
  const router = useRouter();
  const [disc, setDisc] = useState(inicial?.disciplina ?? disciplinas[0]?.id ?? "");
  const [top, setTop] = useState(inicial?.topico ?? "");
  const [qtd, setQtd] = useState(12);
  const [msg, setMsg] = useState<{ erro?: boolean; texto: string } | null>(null);
  const [pendente, start] = useTransition();
  return (
    <div className="space-y-3 rounded-xl border-2 border-tinta bg-creme p-4">
      <p className="font-titulo font-semibold">Gerar flashcards do seu material</p>
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_90px_auto]">
        <Select value={disc} onChange={(e) => { setDisc(e.target.value); setTop(""); }} aria-label="Disciplina">
          {disciplinas.map((d) => (
            <option key={d.id} value={d.id}>{d.nome}</option>
          ))}
        </Select>
        <Select value={top} onChange={(e) => setTop(e.target.value)} aria-label="Tópico">
          <option value="">Toda a disciplina</option>
          {(disciplinas.find((d) => d.id === disc)?.topicos ?? []).map((t) => (
            <option key={t.id} value={t.id}>{t.nome}</option>
          ))}
        </Select>
        <Input type="number" min={1} max={40} value={qtd} onChange={(e) => setQtd(Number(e.target.value))} aria-label="Quantidade" />
        <Botao
          variante="musgo"
          disabled={pendente || !ia || !disc}
          onClick={() =>
            start(async () => {
              setMsg({ texto: "Gerando…" });
              const r = await gerarFlashcardsAction({ disciplinaId: disc, topicoId: top || null, quantidade: qtd });
              setMsg(r.erro ? { erro: true, texto: r.erro } : { texto: `${r.geradas} flashcards criados.${r.aviso ? ` ${r.aviso}` : ""}` });
              router.refresh();
            })
          }
        >
          {pendente ? "Gerando…" : "Gerar"}
        </Botao>
      </div>
      {!ia && <p className="text-xs text-correcao">A IA não está configurada (ANTHROPIC_API_KEY).</p>}
      {msg && <Aviso tipo={msg.erro ? "erro" : "ok"}>{msg.texto}</Aviso>}
    </div>
  );
}
