"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { editarQuestao, excluirQuestao } from "@/app/actions/estudo";
import { Botao } from "@/components/ui/botao";
import { Campo, Select, Textarea } from "@/components/ui/campos";
import { DIFICULDADES, type Dificuldade, type Questao } from "@/lib/tipos";

export function FormEditarQuestao({ questao }: { questao: Questao }) {
  const router = useRouter();
  const [enunciado, setEnunciado] = useState(questao.enunciado);
  const [alts, setAlts] = useState(questao.alternativas);
  const [gabarito, setGabarito] = useState(questao.gabarito);
  const [explicacao, setExplicacao] = useState(questao.explicacao);
  const [dif, setDif] = useState<Dificuldade>(questao.dificuldade);
  const [pendente, start] = useTransition();
  const cebraspe = questao.banca === "CEBRASPE";

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          await editarQuestao(questao.id, { enunciado, alternativas: alts, gabarito, explicacao, dificuldade: dif });
          router.push("/questoes");
        });
      }}
    >
      <Campo rotulo="Enunciado">
        <Textarea rows={6} value={enunciado} onChange={(e) => setEnunciado(e.target.value)} />
      </Campo>
      {!cebraspe &&
        alts.map((a, i) => (
          <Campo key={a.letra} rotulo={`Alternativa ${a.letra}`}>
            <Textarea rows={2} className="min-h-0" value={a.texto} onChange={(e) => setAlts(alts.map((x, j) => (j === i ? { ...x, texto: e.target.value } : x)))} />
          </Campo>
        ))}
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo rotulo="Gabarito">
          <Select value={gabarito} onChange={(e) => setGabarito(e.target.value)}>
            {alts.map((a) => (
              <option key={a.letra} value={a.letra}>{cebraspe ? (a.letra === "C" ? "Certo" : "Errado") : a.letra}</option>
            ))}
          </Select>
        </Campo>
        <Campo rotulo="Dificuldade">
          <Select value={dif} onChange={(e) => setDif(e.target.value as Dificuldade)}>
            {DIFICULDADES.map((d) => (
              <option key={d.valor} value={d.valor}>{d.nome}</option>
            ))}
          </Select>
        </Campo>
      </div>
      <Campo rotulo="Explicação">
        <Textarea rows={5} value={explicacao} onChange={(e) => setExplicacao(e.target.value)} />
      </Campo>
      <div className="flex justify-between">
        <Botao disabled={pendente}>{pendente ? "Salvando…" : "Salvar questão"}</Botao>
        <Botao
          type="button"
          variante="perigo"
          onClick={() => {
            if (confirm("Excluir esta questão?")) start(async () => { await excluirQuestao(questao.id); router.push("/questoes"); });
          }}
        >
          Excluir
        </Botao>
      </div>
    </form>
  );
}
