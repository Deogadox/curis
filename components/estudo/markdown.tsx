import { Fragment } from "react";

function inline(texto: string) {
  // **negrito** e ==marca-texto==
  const partes = texto.split(/(\*\*[^*]+\*\*|==[^=]+==)/g);
  return partes.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**")) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("==") && p.endsWith("==")) return <mark key={i}>{p.slice(2, -2)}</mark>;
    return <Fragment key={i}>{p}</Fragment>;
  });
}

/** Markdown simples e seguro (sem HTML): títulos, listas, citações, negrito e marca-texto. */
export function Markdown({ texto }: { texto: string }) {
  const blocos: React.ReactNode[] = [];
  let lista: string[] = [];
  const fecharLista = () => {
    if (lista.length) {
      blocos.push(
        <ul key={blocos.length} className="my-2 list-disc space-y-1 pl-6">
          {lista.map((l, i) => (
            <li key={i}>{inline(l)}</li>
          ))}
        </ul>,
      );
      lista = [];
    }
  };
  for (const linha of texto.split("\n")) {
    const l = linha.trimEnd();
    if (/^\s*[-*]\s+/.test(l)) {
      lista.push(l.replace(/^\s*[-*]\s+/, ""));
      continue;
    }
    fecharLista();
    if (!l.trim()) continue;
    if (l.startsWith("### ")) blocos.push(<h4 key={blocos.length} className="mt-4 font-titulo text-lg font-semibold">{inline(l.slice(4))}</h4>);
    else if (l.startsWith("## ")) blocos.push(<h3 key={blocos.length} className="mt-6 font-titulo text-xl font-semibold">{inline(l.slice(3))}</h3>);
    else if (l.startsWith("# ")) blocos.push(<h2 key={blocos.length} className="mt-6 font-titulo text-2xl font-bold">{inline(l.slice(2))}</h2>);
    else if (l.startsWith("> ")) blocos.push(<blockquote key={blocos.length} className="my-3 border-l-4 border-terra/60 pl-3 text-tinta/75">{inline(l.slice(2))}</blockquote>);
    else blocos.push(<p key={blocos.length} className="my-2">{inline(l)}</p>);
  }
  fecharLista();
  return <div className="texto-leitura">{blocos}</div>;
}
