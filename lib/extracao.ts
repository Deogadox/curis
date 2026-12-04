import "server-only";
import type { PaginaMaterial } from "./tipos";

const TAMANHO_PAGINA_VIRTUAL = 3500;

function limpar(texto: string) {
  return texto.replace(/\u0000/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

/** Divide um texto corrido em "páginas" virtuais para permitir citação. */
export function paginar(texto: string): PaginaMaterial[] {
  const limpo = limpar(texto);
  if (!limpo) return [];
  const paragrafos = limpo.split(/\n\s*\n/);
  const paginas: PaginaMaterial[] = [];
  let atual = "";
  for (const p of paragrafos) {
    if ((atual + "\n\n" + p).length > TAMANHO_PAGINA_VIRTUAL && atual) {
      paginas.push({ pagina: paginas.length + 1, texto: atual });
      atual = p;
    } else {
      atual = atual ? atual + "\n\n" + p : p;
    }
  }
  if (atual) paginas.push({ pagina: paginas.length + 1, texto: atual });
  return paginas;
}

export async function extrairPdf(buffer: ArrayBuffer | Uint8Array): Promise<PaginaMaterial[]> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: false });
  return text
    .map((t, i) => ({ pagina: i + 1, texto: limpar(t) }))
    .filter((p) => p.texto.length > 0);
}

export async function extrairDocx(buffer: ArrayBuffer): Promise<PaginaMaterial[]> {
  const mammoth = await import("mammoth");
  const { value } = await mammoth.extractRawText({ buffer: Buffer.from(buffer) });
  return paginar(value);
}

export async function extrairPptx(buffer: ArrayBuffer): Promise<PaginaMaterial[]> {
  const JSZip = (await import("jszip")).default;
  const zip = await JSZip.loadAsync(buffer);
  const slides = Object.keys(zip.files)
    .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]));
  const paginas: PaginaMaterial[] = [];
  for (const nome of slides) {
    const xml = await zip.files[nome].async("string");
    const trechos = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => decodificarEntidades(m[1]));
    const texto = limpar(trechos.join(" "));
    if (texto) paginas.push({ pagina: Number(nome.match(/\d+/)![0]), texto });
  }
  return paginas;
}

function decodificarEntidades(s: string) {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, "&");
}

/** Baixa um artigo e devolve o texto principal (sem scripts, menus etc.). */
export async function extrairLink(url: string): Promise<{ titulo: string; paginas: PaginaMaterial[] }> {
  const resp = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; CurisBot/1.0)" }, signal: AbortSignal.timeout(15000) });
  if (!resp.ok) throw new Error(`Não foi possível abrir o link (HTTP ${resp.status})`);
  const html = await resp.text();
  const titulo = decodificarEntidades(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() ?? url);
  const corpo = (html.match(/<article[\s\S]*?<\/article>/i)?.[0] ?? html.match(/<body[\s\S]*<\/body>/i)?.[0] ?? html)
    .replace(/<(script|style|nav|header|footer|aside|noscript|svg|form)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|div|h[1-6]|li|br|tr)>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  return { titulo, paginas: paginar(decodificarEntidades(corpo)) };
}

export function ehYoutube(url: string) {
  return /(?:youtube\.com|youtu\.be)\//i.test(url);
}

export async function tituloYoutube(url: string) {
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return null;
    const j = (await r.json()) as { title?: string };
    return j.title ?? null;
  } catch {
    return null;
  }
}

export async function extrairArquivo(nome: string, buffer: ArrayBuffer): Promise<{ tipo: string; paginas: PaginaMaterial[] }> {
  const ext = nome.toLowerCase().split(".").pop() ?? "";
  if (ext === "pdf") return { tipo: "pdf", paginas: await extrairPdf(buffer) };
  if (ext === "docx") return { tipo: "docx", paginas: await extrairDocx(buffer) };
  if (ext === "pptx") return { tipo: "pptx", paginas: await extrairPptx(buffer) };
  if (["txt", "md", "markdown", "csv"].includes(ext)) return { tipo: "texto", paginas: paginar(new TextDecoder().decode(buffer)) };
  throw new Error("Formato não suportado. Use PDF, DOCX, PPTX, TXT ou MD.");
}

/**
 * Monta o contexto de fonte para a IA: páginas dos materiais marcadas com
 * [MATERIAL id | título | pág. N]. Prioriza páginas que citam o tópico.
 */
export function montarContexto(
  materiais: { id: string; titulo: string; paginas: PaginaMaterial[] }[],
  termos: string,
  limiteCaracteres = 180_000,
) {
  const palavras = termos
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((p) => p.length > 3);
  const candidatas = materiais.flatMap((m) =>
    m.paginas.map((p) => {
      const norm = p.texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
      const score = palavras.reduce((s, w) => s + (norm.split(w).length - 1), 0);
      return { material: m, pagina: p, score };
    }),
  );
  const total = candidatas.reduce((s, c) => s + c.pagina.texto.length, 0);
  const escolhidas =
    total <= limiteCaracteres
      ? candidatas
      : (() => {
          const ordenadas = [...candidatas].sort((a, b) => b.score - a.score);
          const sel: typeof candidatas = [];
          let soma = 0;
          for (const c of ordenadas) {
            if (soma + c.pagina.texto.length > limiteCaracteres) continue;
            sel.push(c);
            soma += c.pagina.texto.length;
          }
          return sel.sort((a, b) => (a.material.id === b.material.id ? a.pagina.pagina - b.pagina.pagina : 0));
        })();
  return escolhidas
    .map((c) => `[MATERIAL ${c.material.id} | ${c.material.titulo} | pág. ${c.pagina.pagina}]\n${c.pagina.texto}`)
    .join("\n\n---\n\n");
}
