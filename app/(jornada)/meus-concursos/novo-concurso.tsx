"use client";

import { useState, useTransition } from "react";
import { FileText, ScrollText, Sparkles } from "lucide-react";
import { Botao } from "@/components/ui/botao";
import { Campo, Input, Textarea } from "@/components/ui/campos";
import { Aviso } from "@/components/ui/papel";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { criarConcursoDeEdital, criarConcursoExemplo } from "./actions";

export function NovoConcurso({ userId, ia }: { userId: string; ia: boolean }) {
  const [aba, setAba] = useState<"pdf" | "texto" | "exemplo">("pdf");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [texto, setTexto] = useState("");
  const [cargo, setCargo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [etapa, setEtapa] = useState<string | null>(null);
  const [pendente, start] = useTransition();

  function enviar() {
    setErro(null);
    start(async () => {
      try {
        let storagePath: string | undefined;
        if (aba === "pdf") {
          if (!arquivo) return setErro("Escolha o PDF do edital.");
          setEtapa("Enviando o PDF…");
          const supabase = createClient();
          storagePath = `${userId}/editais/${crypto.randomUUID()}.pdf`;
          const { error } = await supabase.storage.from("materiais").upload(storagePath, arquivo, { contentType: "application/pdf" });
          if (error) {
            setEtapa(null);
            return setErro(`Falha no envio: ${error.message}`);
          }
        }
        setEtapa("Lendo o edital e desenhando o mapa… (pode levar até 1 minuto)");
        const r = await criarConcursoDeEdital({ storagePath, texto: aba === "texto" ? texto : undefined, cargo });
        if (r?.erro) setErro(r.erro);
      } finally {
        setEtapa(null);
      }
    });
  }

  const abas = [
    { v: "pdf" as const, n: "PDF do edital", i: FileText },
    { v: "texto" as const, n: "Colar texto", i: ScrollText },
    { v: "exemplo" as const, n: "Concurso de exemplo", i: Sparkles },
  ];

  return (
    <div className="borda-traco bg-creme shadow-papel" style={{ backgroundImage: "var(--grain)" }}>
      <div className="flex border-b-2 border-dashed border-tinta/25">
        {abas.map(({ v, n, i: Icone }) => (
          <button key={v} onClick={() => setAba(v)} className={cn("flex flex-1 items-center justify-center gap-2 px-2 py-3 text-sm", aba === v ? "font-bold text-terracota" : "text-tinta/70")}>
            <Icone className="size-4" />
            <span className="hidden sm:inline">{n}</span>
            <span className="sm:hidden">{n.split(" ")[0]}</span>
          </button>
        ))}
      </div>
      <div className="space-y-4 p-5">
        {aba !== "exemplo" && !ia && (
          <Aviso tipo="erro">A IA ainda não está configurada (ANTHROPIC_API_KEY). Use o concurso de exemplo ou configure a chave.</Aviso>
        )}
        {aba === "pdf" && (
          <label className="borda-mao flex cursor-pointer flex-col items-center gap-2 p-8 text-center hover:bg-pergaminho/60">
            <FileText className="size-8 text-terra" />
            <span className="font-semibold">{arquivo ? arquivo.name : "Clique para escolher o PDF do edital"}</span>
            <span className="text-xs text-tinta/60">Até 50 MB. PDFs escaneados também funcionam.</span>
            <input type="file" accept="application/pdf" className="sr-only" onChange={(e) => setArquivo(e.target.files?.[0] ?? null)} />
          </label>
        )}
        {aba === "texto" && (
          <Campo rotulo="Texto do edital" dica="Inclua o quadro de provas e o conteúdo programático.">
            <Textarea rows={10} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Cole aqui o edital…" />
          </Campo>
        )}
        {aba !== "exemplo" && (
          <Campo rotulo="Cargo de interesse (se o edital tiver vários)">
            <Input value={cargo} onChange={(e) => setCargo(e.target.value)} placeholder="Ex.: Técnico Judiciário – Área Administrativa" />
          </Campo>
        )}
        {aba === "exemplo" && (
          <div className="space-y-3 text-sm">
            <p>
              Cria o concurso fictício <strong>Prefeitura de Vila Serena 2027 – Assistente Administrativo</strong> (FGV), com 4 disciplinas, 19 tópicos, uma
              apostila de Português, 10 questões com gabarito comentado e 8 flashcards. Funciona mesmo sem a IA configurada.
            </p>
            <p className="text-tinta/70">
              Para testar a extração com IA, use os PDFs da pasta <code className="font-mono">exemplos/</code> do projeto.
            </p>
          </div>
        )}
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        {etapa && <p className="font-mono text-sm text-terra">{etapa}</p>}
        {aba === "exemplo" ? (
          <Botao variante="musgo" disabled={pendente} onClick={() => start(() => criarConcursoExemplo())}>
            {pendente ? "Criando…" : "Criar concurso de exemplo"}
          </Botao>
        ) : (
          <Botao variante="terracota" disabled={pendente || !ia} onClick={enviar}>
            {pendente ? "Processando…" : "Extrair edital"}
          </Botao>
        )}
      </div>
    </div>
  );
}
