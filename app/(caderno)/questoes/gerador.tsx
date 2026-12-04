"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { gerarQuestoesAction } from "@/app/actions/estudo";
import { Botao } from "@/components/ui/botao";
import { Campo, Input, Select } from "@/components/ui/campos";
import { Aviso } from "@/components/ui/papel";
import { BANCAS, DIFICULDADES, type Banca, type Dificuldade } from "@/lib/tipos";

type Disc = { id: string; nome: string; topicos: { id: string; nome: string }[] };

export function GeradorQuestoes({
  disciplinas,
  materiais,
  bancaPadrao,
  inicial,
  ia,
}: {
  disciplinas: Disc[];
  materiais: { id: string; titulo: string; disciplina_id: string | null }[];
  bancaPadrao: Banca;
  inicial: { disciplina?: string; topico?: string; material?: string };
  ia: boolean;
}) {
  const router = useRouter();
  const [disc, setDisc] = useState(inicial.disciplina ?? disciplinas[0]?.id ?? "");
  const [top, setTop] = useState(inicial.topico ?? "");
  const [mat, setMat] = useState(inicial.material ?? "");
  const [banca, setBanca] = useState<Banca>(bancaPadrao);
  const [dif, setDif] = useState<Dificuldade | "misto">("misto");
  const [qtd, setQtd] = useState(10);
  const [msg, setMsg] = useState<{ tipo: "erro" | "ok" | "info"; texto: string; ids?: string[] } | null>(null);
  const [pendente, start] = useTransition();
  const topicos = disciplinas.find((d) => d.id === disc)?.topicos ?? [];
  const mats = materiais.filter((m) => !disc || m.disciplina_id === disc || m.id === mat);

  function gerar() {
    setMsg({ tipo: "info", texto: "Lendo o material e escrevendo as questões… (30 a 90 segundos)" });
    start(async () => {
      const r = await gerarQuestoesAction({ disciplinaId: disc, topicoId: top || null, materialId: mat || null, banca, dificuldade: dif, quantidade: qtd });
      if (r.erro) setMsg({ tipo: "erro", texto: r.erro });
      else {
        setMsg({ tipo: "ok", texto: `${r.geradas} questões geradas.${r.aviso ? ` Observação: ${r.aviso}` : ""}`, ids: r.ids });
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-4 rounded-xl border-2 border-tinta bg-creme p-5">
      {!ia && <Aviso tipo="erro">A IA não está configurada (ANTHROPIC_API_KEY).</Aviso>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo rotulo="Disciplina">
          <Select value={disc} onChange={(e) => { setDisc(e.target.value); setTop(""); setMat(""); }}>
            {disciplinas.map((d) => (
              <option key={d.id} value={d.id}>{d.nome}</option>
            ))}
          </Select>
        </Campo>
        <Campo rotulo="Tópico do edital">
          <Select value={top} onChange={(e) => setTop(e.target.value)}>
            <option value="">Qualquer tópico do material</option>
            {topicos.map((t) => (
              <option key={t.id} value={t.id}>{t.nome}</option>
            ))}
          </Select>
        </Campo>
        <Campo rotulo="Material-fonte" dica={mats.length ? undefined : "Nenhum material associado a esta disciplina."}>
          <Select value={mat} onChange={(e) => setMat(e.target.value)}>
            <option value="">Todos os materiais da disciplina</option>
            {mats.map((m) => (
              <option key={m.id} value={m.id}>{m.titulo}</option>
            ))}
          </Select>
        </Campo>
        <Campo rotulo="Banca">
          <Select value={banca} onChange={(e) => setBanca(e.target.value as Banca)}>
            {BANCAS.map((b) => (
              <option key={b.valor} value={b.valor}>{b.nome} · {b.descricao}</option>
            ))}
          </Select>
        </Campo>
        <Campo rotulo="Dificuldade">
          <Select value={dif} onChange={(e) => setDif(e.target.value as Dificuldade | "misto")}>
            <option value="misto">Misturar</option>
            {DIFICULDADES.map((d) => (
              <option key={d.valor} value={d.valor}>{d.nome}</option>
            ))}
          </Select>
        </Campo>
        <Campo rotulo="Quantidade">
          <Input type="number" min={1} max={30} value={qtd} onChange={(e) => setQtd(Number(e.target.value))} />
        </Campo>
      </div>
      <p className="text-xs text-tinta/60">As questões usam somente o material enviado e trazem a página do trecho que sustenta o gabarito.</p>
      {msg && (
        <Aviso tipo={msg.tipo === "erro" ? "erro" : msg.tipo === "ok" ? "ok" : "info"}>
          {msg.texto}{" "}
          {msg.ids?.length ? (
            <Link className="font-semibold underline" href={`/questoes?praticar=1&ids=${msg.ids.join(",")}`}>
              Resolver agora
            </Link>
          ) : null}
        </Aviso>
      )}
      <Botao variante="terracota" onClick={gerar} disabled={pendente || !disc || !ia}>
        {pendente ? "Gerando…" : `Gerar ${qtd} questões`}
      </Botao>
    </div>
  );
}
