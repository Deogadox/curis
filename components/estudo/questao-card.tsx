"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Flag, Star } from "lucide-react";
import { denunciarQuestao, favoritarQuestao, responderQuestao, type RespostaQuestao } from "@/app/actions/estudo";
import { Botao } from "@/components/ui/botao";
import { Textarea } from "@/components/ui/campos";
import type { Questao } from "@/lib/tipos";
import { cn } from "@/lib/utils";
import { Recompensa } from "./recompensa";

export type QuestaoComFonte = Questao & { material_titulo?: string | null };

const NOMES_BANCA: Record<string, string> = { CEBRASPE: "CEBRASPE", FGV: "FGV", FCC: "FCC", CESGRANRIO: "CESGRANRIO", VUNESP: "VUNESP", MULTIPLA: "Múltipla escolha" };
const NOMES_DIF: Record<string, string> = { facil: "fácil", medio: "médio", dificil: "difícil" };

export function QuestaoCard({
  questao,
  numero,
  origem = "estudo",
  onRespondida,
}: {
  questao: QuestaoComFonte;
  numero?: number;
  origem?: "estudo" | "revisao";
  onRespondida?: (r: RespostaQuestao) => void;
}) {
  const [escolha, setEscolha] = useState<string | null>(null);
  const [resultado, setResultado] = useState<RespostaQuestao | null>(null);
  const [favorita, setFavorita] = useState(questao.favorita);
  const [denunciando, setDenunciando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [denunciada, setDenunciada] = useState(questao.denunciada);
  const [pendente, start] = useTransition();
  const inicio = useRef(Date.now());

  useEffect(() => {
    inicio.current = Date.now();
    setEscolha(null);
    setResultado(null);
    setFavorita(questao.favorita);
    setDenunciada(questao.denunciada);
  }, [questao.id, questao.favorita, questao.denunciada]);

  const cebraspe = questao.banca === "CEBRASPE";

  function confirmar() {
    if (!escolha) return;
    start(async () => {
      const r = await responderQuestao({ questaoId: questao.id, resposta: escolha, tempoSeg: (Date.now() - inicio.current) / 1000, origem });
      setResultado(r);
      onRespondida?.(r);
    });
  }

  // atalhos de teclado: letras escolhem, Enter confirma
  useEffect(() => {
    function tecla(e: KeyboardEvent) {
      if (resultado || (e.target as HTMLElement)?.tagName === "TEXTAREA" || (e.target as HTMLElement)?.tagName === "INPUT") return;
      const k = e.key.toUpperCase();
      if (questao.alternativas.some((a) => a.letra === k)) setEscolha(k);
      if (e.key === "Enter" && escolha) confirmar();
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [escolha, resultado, questao.id]);

  return (
    <article className="pautado">
      <header className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-tinta/60">
        {numero !== undefined && <span className="font-semibold text-tinta">Questão {numero}</span>}
        <span>{NOMES_BANCA[questao.banca] ?? questao.banca}</span>
        <span>· {NOMES_DIF[questao.dificuldade]}</span>
        <span className="ml-auto flex items-center gap-2">
          <button
            onClick={() => {
              setFavorita(!favorita);
              favoritarQuestao(questao.id, !favorita);
            }}
            aria-label={favorita ? "Remover dos favoritos" : "Favoritar"}
            className={cn("rounded p-1", favorita ? "text-dourado" : "text-tinta/40 hover:text-tinta")}
          >
            <Star className="size-4" fill={favorita ? "currentColor" : "none"} />
          </button>
          <button onClick={() => setDenunciando((d) => !d)} aria-label="Denunciar erro" className={cn("rounded p-1", denunciada ? "text-correcao" : "text-tinta/40 hover:text-tinta")}>
            <Flag className="size-4" />
          </button>
        </span>
      </header>

      {denunciando && (
        <div className="mb-3 space-y-2 rounded-lg border-2 border-dashed border-correcao/60 p-3">
          <p className="text-sm font-semibold text-correcao">O que está errado nesta questão?</p>
          <Textarea rows={2} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: o gabarito não bate com a apostila" />
          <Botao
            tamanho="p"
            variante="perigo"
            onClick={() => {
              denunciarQuestao(questao.id, motivo);
              setDenunciada(true);
              setDenunciando(false);
            }}
          >
            Enviar denúncia
          </Botao>
        </div>
      )}
      {denunciada && !denunciando && <p className="mb-2 text-xs text-correcao">Questão marcada com erro. Você pode corrigi-la no banco de questões.</p>}

      <p className="texto-leitura whitespace-pre-line text-tinta">{questao.enunciado}</p>

      <div className={cn("mt-4", cebraspe ? "flex gap-3" : "space-y-2")} role="radiogroup">
        {questao.alternativas.map((a) => {
          const sel = escolha === a.letra;
          const certa = resultado && a.letra === resultado.gabarito;
          const errada = resultado && sel && !resultado.correta;
          return (
            <button
              key={a.letra}
              role="radio"
              aria-checked={sel}
              disabled={Boolean(resultado)}
              onClick={() => setEscolha(a.letra)}
              className={cn(
                "flex items-start gap-3 rounded-[10px_13px_9px_12px] border-2 bg-creme px-3 py-2.5 text-left transition-colors",
                cebraspe ? "flex-1 justify-center" : "w-full",
                !resultado && (sel ? "border-tinta bg-pergaminho" : "border-tinta/25 hover:border-tinta/60"),
                certa && "border-musgo bg-musgo/10",
                errada && "border-correcao bg-correcao/10",
                resultado && !certa && !errada && "border-tinta/15 opacity-70",
              )}
            >
              <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full border-2 font-mono text-sm font-semibold", sel || certa ? "border-tinta bg-tinta text-creme" : "border-tinta/50", certa && "border-musgo bg-musgo", errada && "border-correcao bg-correcao")}>
                {a.letra}
              </span>
              <span className="pt-0.5 texto-leitura !text-base">{cebraspe ? (a.letra === "C" ? "Certo" : "Errado") : a.texto}</span>
            </button>
          );
        })}
      </div>

      {!resultado ? (
        <div className="mt-4 flex items-center gap-3">
          <Botao onClick={confirmar} disabled={!escolha || pendente}>
            {pendente ? "Corrigindo…" : "Responder"}
          </Botao>
          <span className="hidden font-mono text-xs text-tinta/50 sm:inline">atalho: tecla da letra + Enter</span>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className={cn("carimbo -rotate-3 px-3 py-1 text-sm font-bold", resultado.correta ? "text-musgo" : "text-correcao")}>
              {resultado.correta ? "Certo!" : `Errado · gabarito ${resultado.gabarito}`}
            </span>
            <Recompensa r={resultado.atividade} topicoConcluido={resultado.topicoConcluido} />
          </div>
          <section className="rounded-lg border-l-4 border-terra bg-pergaminho/60 p-4">
            <h4 className="font-titulo text-base font-semibold">Por que</h4>
            <p className="texto-leitura mt-1 whitespace-pre-line">{questao.explicacao}</p>
            {Object.keys(questao.explicacoes_alternativas ?? {}).length > 0 && !cebraspe && (
              <ul className="mt-3 space-y-1.5 text-sm">
                {questao.alternativas.map((a) =>
                  questao.explicacoes_alternativas[a.letra] ? (
                    <li key={a.letra} className="flex gap-2">
                      <span className={cn("font-mono font-semibold", a.letra === resultado.gabarito ? "text-musgo" : "text-correcao")}>{a.letra})</span>
                      <span>{questao.explicacoes_alternativas[a.letra]}</span>
                    </li>
                  ) : null,
                )}
              </ul>
            )}
          </section>
          {(questao.fonte_trecho || questao.material_titulo) && (
            <p className="text-sm text-tinta/75">
              <span className="font-mono text-xs uppercase text-terra">Fonte</span>{" "}
              {questao.material_titulo ?? "Material enviado"}
              {questao.fonte_pagina ? `, pág. ${questao.fonte_pagina}` : ""}
              {questao.fonte_trecho && (
                <>
                  : <mark>“{questao.fonte_trecho}”</mark>
                </>
              )}
            </p>
          )}
        </div>
      )}
    </article>
  );
}
