"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { FileText, Link2, NotebookPen, Trash2, Video as Youtube } from "lucide-react";
import { adicionarLink, adicionarTexto, atualizarAssociacao, complementarTexto, excluirMaterial, processarArquivo } from "@/app/actions/materiais";
import { Botao } from "@/components/ui/botao";
import { Campo, Input, Select, Textarea } from "@/components/ui/campos";
import { Aviso, Vazio } from "@/components/ui/papel";
import { createClient } from "@/lib/supabase/client";
import type { Material } from "@/lib/tipos";
import { cn } from "@/lib/utils";

type Disc = { id: string; nome: string; topicos: { id: string; nome: string }[] };
type Mat = Omit<Material, "paginas"> & { numPaginas: number };

function SeletorAssociacao({ disciplinas, disc, top, onChange }: { disciplinas: Disc[]; disc: string; top: string; onChange: (d: string, t: string) => void }) {
  const topicos = disciplinas.find((d) => d.id === disc)?.topicos ?? [];
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <Select value={disc} onChange={(e) => onChange(e.target.value, "")} aria-label="Disciplina">
        <option value="">Disciplina (opcional)</option>
        {disciplinas.map((d) => (
          <option key={d.id} value={d.id}>
            {d.nome}
          </option>
        ))}
      </Select>
      <Select value={top} onChange={(e) => onChange(disc, e.target.value)} disabled={!disc} aria-label="Tópico">
        <option value="">Toda a disciplina</option>
        {topicos.map((t) => (
          <option key={t.id} value={t.id}>
            {t.nome}
          </option>
        ))}
      </Select>
    </div>
  );
}

const ICONES: Record<string, typeof FileText> = { pdf: FileText, docx: FileText, pptx: FileText, texto: NotebookPen, link: Link2, youtube: Youtube };

export function Materiais({ userId, concursoId, materiais, disciplinas }: { userId: string; concursoId: string; materiais: Mat[]; disciplinas: Disc[] }) {
  const [aba, setAba] = useState<"arquivo" | "link" | "texto">("arquivo");
  const [disc, setDisc] = useState("");
  const [top, setTop] = useState("");
  const [arquivos, setArquivos] = useState<File[]>([]);
  const [url, setUrl] = useState("");
  const [transcricao, setTranscricao] = useState("");
  const [titulo, setTitulo] = useState("");
  const [texto, setTexto] = useState("");
  const [msg, setMsg] = useState<{ tipo: "erro" | "ok" | "info"; texto: string } | null>(null);
  const [pendente, start] = useTransition();
  const [complementando, setComplementando] = useState<string | null>(null);
  const [textoComp, setTextoComp] = useState("");

  const assoc = { concursoId, disciplinaId: disc || null, topicoId: top || null };
  const nomeDisc = (id: string | null) => disciplinas.find((d) => d.id === id)?.nome;
  const nomeTop = (id: string | null) => disciplinas.flatMap((d) => d.topicos).find((t) => t.id === id)?.nome;

  function enviar() {
    setMsg(null);
    start(async () => {
      if (aba === "arquivo") {
        if (!arquivos.length) return setMsg({ tipo: "erro", texto: "Escolha ao menos um arquivo." });
        const supabase = createClient();
        for (const f of arquivos) {
          setMsg({ tipo: "info", texto: `Enviando ${f.name}…` });
          const ext = f.name.split(".").pop();
          const path = `${userId}/materiais/${crypto.randomUUID()}.${ext}`;
          const { error } = await supabase.storage.from("materiais").upload(path, f, { contentType: f.type || undefined });
          if (error) return setMsg({ tipo: "erro", texto: `Falha ao enviar ${f.name}: ${error.message}` });
          setMsg({ tipo: "info", texto: `Extraindo o texto de ${f.name}…` });
          const r = await processarArquivo({ ...assoc, storagePath: path, nome: f.name });
          if (r.erro) return setMsg({ tipo: "erro", texto: `${f.name}: ${r.erro}` });
          if (r.aviso) setMsg({ tipo: "info", texto: r.aviso });
        }
        setArquivos([]);
        setMsg((m) => (m?.tipo === "info" && m.texto.includes("escaneado") ? m : { tipo: "ok", texto: "Material adicionado." }));
      } else if (aba === "link") {
        const r = await adicionarLink({ ...assoc, url, transcricao });
        if (r.erro) return setMsg({ tipo: "erro", texto: r.erro });
        setUrl("");
        setTranscricao("");
        setMsg({ tipo: r.aviso ? "info" : "ok", texto: r.aviso ?? "Link adicionado." });
      } else {
        const r = await adicionarTexto({ ...assoc, titulo, texto });
        if (r.erro) return setMsg({ tipo: "erro", texto: r.erro });
        setTitulo("");
        setTexto("");
        setMsg({ tipo: "ok", texto: "Anotação salva." });
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="borda-traco bg-creme">
        <div className="flex border-b-2 border-dashed border-tinta/25 text-sm">
          {(
            [
              ["arquivo", "Arquivo (PDF, DOCX, PPTX)"],
              ["link", "Link / YouTube"],
              ["texto", "Anotação"],
            ] as const
          ).map(([v, n]) => (
            <button key={v} onClick={() => setAba(v)} className={cn("flex-1 px-2 py-3", aba === v ? "font-bold text-terracota" : "text-tinta/70")}>
              {n}
            </button>
          ))}
        </div>
        <div className="space-y-3 p-4">
          {aba === "arquivo" && (
            <label className="borda-mao flex cursor-pointer flex-col items-center gap-1 p-6 text-center hover:bg-pergaminho/60">
              <FileText className="size-7 text-terra" />
              <span className="text-sm font-semibold">{arquivos.length ? arquivos.map((a) => a.name).join(", ") : "Escolha apostilas, slides ou anotações"}</span>
              <span className="text-xs text-tinta/60">PDF, DOCX, PPTX, TXT ou MD</span>
              <input type="file" multiple accept=".pdf,.docx,.pptx,.txt,.md" className="sr-only" onChange={(e) => setArquivos(Array.from(e.target.files ?? []))} />
            </label>
          )}
          {aba === "link" && (
            <>
              <Campo rotulo="Endereço" dica="Artigos têm o texto extraído automaticamente. Para vídeos do YouTube, cole a transcrição.">
                <Input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" />
              </Campo>
              {/(youtube\.com|youtu\.be)/.test(url) && (
                <Campo rotulo="Transcrição do vídeo (opcional)">
                  <Textarea rows={5} value={transcricao} onChange={(e) => setTranscricao(e.target.value)} />
                </Campo>
              )}
            </>
          )}
          {aba === "texto" && (
            <>
              <Campo rotulo="Título">
                <Input value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Resumo da aula de crase" />
              </Campo>
              <Campo rotulo="Conteúdo">
                <Textarea rows={8} value={texto} onChange={(e) => setTexto(e.target.value)} />
              </Campo>
            </>
          )}
          <SeletorAssociacao disciplinas={disciplinas} disc={disc} top={top} onChange={(d, t) => { setDisc(d); setTop(t); }} />
          {msg && <Aviso tipo={msg.tipo === "erro" ? "erro" : msg.tipo === "ok" ? "ok" : "info"}>{msg.texto}</Aviso>}
          <Botao variante="terracota" onClick={enviar} disabled={pendente}>
            {pendente ? "Processando…" : "Adicionar material"}
          </Botao>
        </div>
      </div>

      {materiais.length === 0 ? (
        <Vazio titulo="Nenhum material ainda">Envie uma apostila para gerar questões, flashcards e resumos a partir dela.</Vazio>
      ) : (
        <ul className="space-y-2">
          {materiais.map((m) => {
            const Icone = ICONES[m.tipo] ?? FileText;
            return (
              <li key={m.id} className="borda-traco bg-creme p-4">
                <div className="flex items-start gap-3">
                  <Icone className="mt-0.5 size-5 shrink-0 text-terra" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-snug">{m.titulo}</p>
                    <p className="font-mono text-xs text-tinta/60">
                      {m.tipo.toUpperCase()} · {m.numPaginas} pág. · {Math.round(m.total_caracteres / 1000)} mil caracteres
                      {m.disciplina_id && ` · ${nomeDisc(m.disciplina_id)}`}
                      {m.topico_id && ` › ${nomeTop(m.topico_id)}`}
                    </p>
                    {m.url && (
                      <a href={m.url} target="_blank" rel="noreferrer" className="text-xs text-terracota underline">
                        abrir link
                      </a>
                    )}
                    {(m.status === "erro" || m.numPaginas === 0) && (
                      <div className="mt-2 space-y-2">
                        <p className="text-xs text-correcao">{m.erro ?? "Sem texto para usar na geração."}</p>
                        {complementando === m.id ? (
                          <>
                            <Textarea rows={5} value={textoComp} onChange={(e) => setTextoComp(e.target.value)} placeholder="Cole aqui o texto ou a transcrição" />
                            <Botao tamanho="p" onClick={() => start(async () => { await complementarTexto(m.id, textoComp); setComplementando(null); setTextoComp(""); })}>
                              Salvar texto
                            </Botao>
                          </>
                        ) : (
                          <Botao tamanho="p" variante="contorno" onClick={() => setComplementando(m.id)}>
                            Colar texto
                          </Botao>
                        )}
                      </div>
                    )}
                  </div>
                  <button onClick={() => confirm("Excluir este material?") && start(() => excluirMaterial(m.id))} aria-label="Excluir material" className="text-correcao">
                    <Trash2 className="size-4" />
                  </button>
                </div>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="flex-1">
                    <SeletorAssociacao
                      disciplinas={disciplinas}
                      disc={m.disciplina_id ?? ""}
                      top={m.topico_id ?? ""}
                      onChange={(d, t) => start(() => atualizarAssociacao(m.id, d || null, t || null))}
                    />
                  </div>
                  {m.numPaginas > 0 && (
                    <Botao asChild tamanho="p" variante="musgo">
                      <Link href={`/questoes?gerar=1&material=${m.id}${m.disciplina_id ? `&disciplina=${m.disciplina_id}` : ""}${m.topico_id ? `&topico=${m.topico_id}` : ""}`}>
                        Gerar questões
                      </Link>
                    </Botao>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
