"use client";

import { useState, useTransition } from "react";
import { EditorAvatar } from "@/components/perfil/editor-avatar";
import { Botao } from "@/components/ui/botao";
import { Campo, Input, Select } from "@/components/ui/campos";
import { Carimbo } from "@/components/ui/selos";
import { ITENS_GRATIS } from "@/lib/gamificacao";
import { BANCAS, type Avatar } from "@/lib/tipos";
import { cn } from "@/lib/utils";
import { salvarOnboarding } from "./actions";

const NIVEIS = [
  { v: "iniciante", n: "Iniciante", d: "Estou começando agora ou voltando do zero." },
  { v: "intermediario", n: "Intermediário", d: "Já estudei a maior parte das matérias uma vez." },
  { v: "avancado", n: "Avançado", d: "Faço muitas questões e quero lapidar os detalhes." },
];

export function WizardOnboarding({ sugestaoNick }: { sugestaoNick: string }) {
  const [passo, setPasso] = useState(0);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, startTransition] = useTransition();
  const [d, setD] = useState({
    concurso_alvo: "",
    cargo: "",
    banca: "",
    data_prova: "",
    horas_dia: 3,
    nivel_atual: "iniciante",
    nickname: sugestaoNick,
    avatar: { forma: "escudo", cor: "#C96F3B", simbolo: "pena", moldura: "simples" } as Avatar,
  });
  const set = (p: Partial<typeof d>) => setD((x) => ({ ...x, ...p }));

  const passos = ["Seu objetivo", "Sua rotina", "Seu token"];

  function concluir() {
    setErro(null);
    startTransition(async () => {
      const r = await salvarOnboarding(d);
      if (r?.erro) setErro(r.erro);
    });
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold">Prepare a expedição</h1>
        <span className="font-mono text-sm text-tinta/60">
          {passo + 1}/{passos.length}
        </span>
      </div>
      <ol className="mb-6 flex gap-2">
        {passos.map((p, i) => (
          <li key={p} className={cn("flex-1 border-t-4 pt-1 text-xs", i <= passo ? "border-terracota font-semibold" : "border-dashed border-tinta/25 text-tinta/50")}>
            {p}
          </li>
        ))}
      </ol>

      <div className="borda-traco bg-creme p-6 shadow-papel" style={{ backgroundImage: "var(--grain)" }}>
        {passo === 0 && (
          <div className="space-y-4">
            <Campo rotulo="Qual concurso você quer passar?" dica="Pode ser o nome do órgão ou do concurso. Você cadastra o edital no próximo passo.">
              <Input placeholder="Ex.: INSS, TRT, Receita Federal" value={d.concurso_alvo} onChange={(e) => set({ concurso_alvo: e.target.value })} />
            </Campo>
            <Campo rotulo="Cargo">
              <Input placeholder="Ex.: Técnico do Seguro Social" value={d.cargo} onChange={(e) => set({ cargo: e.target.value })} />
            </Campo>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo rotulo="Banca">
                <Select value={d.banca} onChange={(e) => set({ banca: e.target.value })}>
                  <option value="">Ainda não sei</option>
                  {BANCAS.map((b) => (
                    <option key={b.valor} value={b.valor}>
                      {b.nome}
                    </option>
                  ))}
                </Select>
              </Campo>
              <Campo rotulo="Data da prova (se souber)">
                <Input type="date" value={d.data_prova} onChange={(e) => set({ data_prova: e.target.value })} />
              </Campo>
            </div>
          </div>
        )}

        {passo === 1 && (
          <div className="space-y-5">
            <Campo rotulo={`Horas disponíveis por dia: ${d.horas_dia}h`}>
              <input type="range" min={0.5} max={10} step={0.5} value={d.horas_dia} onChange={(e) => set({ horas_dia: Number(e.target.value) })} className="w-full accent-terracota" />
            </Campo>
            <div>
              <p className="mb-2 text-sm font-semibold">Seu nível atual</p>
              <div className="grid gap-2">
                {NIVEIS.map((n) => (
                  <button
                    type="button"
                    key={n.v}
                    onClick={() => set({ nivel_atual: n.v })}
                    className={cn("rounded-xl border-2 p-3 text-left", d.nivel_atual === n.v ? "border-tinta bg-pergaminho shadow-papel" : "border-dashed border-tinta/30")}
                  >
                    <span className="font-semibold">{n.n}</span>
                    <span className="block text-sm text-tinta/70">{n.d}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {passo === 2 && (
          <div className="space-y-5">
            <Campo rotulo="Nickname" dica="É como você aparece no mapa e na liga semanal.">
              <Input value={d.nickname} maxLength={20} onChange={(e) => set({ nickname: e.target.value })} />
            </Campo>
            <EditorAvatar valor={d.avatar} onChange={(avatar) => set({ avatar })} simbolos={ITENS_GRATIS.simbolos} cores={ITENS_GRATIS.cores} molduras={ITENS_GRATIS.molduras} />
            <p className="text-sm text-tinta/70">
              Mais símbolos, tintas e molduras podem ser comprados com moedas. <Carimbo cor="dourado">em breve no seu bolso</Carimbo>
            </p>
          </div>
        )}

        {erro && <p className="mt-4 text-sm text-correcao">{erro}</p>}

        <div className="mt-6 flex justify-between">
          <Botao variante="fantasma" disabled={passo === 0} onClick={() => setPasso((p) => p - 1)}>
            Voltar
          </Botao>
          {passo < passos.length - 1 ? (
            <Botao onClick={() => setPasso((p) => p + 1)}>Continuar</Botao>
          ) : (
            <Botao variante="terracota" onClick={concluir} disabled={pendente || d.nickname.trim().length < 3}>
              {pendente ? "Salvando…" : "Partir em jornada"}
            </Botao>
          )}
        </div>
      </div>
    </div>
  );
}
