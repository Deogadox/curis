// Gera exemplos/edital-ficticio.pdf e exemplos/apostila-portugues.pdf a partir de lib/exemplo.ts
// Uso: npm run exemplos (Node 22.6+; usa --experimental-strip-types)
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { writeFileSync, mkdirSync } from "node:fs";
const mod = await import("../lib/exemplo.ts");

async function gerar(arquivo, paginas) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const size = 10.5, margem = 56, largura = 595 - 2 * margem, alturaLinha = 15;
  for (const texto of paginas) {
    let page = pdf.addPage([595, 842]);
    let y = 842 - margem;
    for (const par of texto.split("\n")) {
      const palavras = par.split(" ");
      let linha = "";
      const escrever = (l) => {
        if (y < margem) { page = pdf.addPage([595, 842]); y = 842 - margem; }
        page.drawText(l, { x: margem, y, size, font, color: rgb(0.12, 0.16, 0.23) });
        y -= alturaLinha;
      };
      for (const p of palavras) {
        const t = linha ? linha + " " + p : p;
        if (font.widthOfTextAtSize(t, size) > largura) { escrever(linha); linha = p; } else linha = t;
      }
      escrever(linha);
    }
  }
  writeFileSync(arquivo, await pdf.save());
  console.log("gerado:", arquivo);
}

mkdirSync(new URL("../exemplos/", import.meta.url), { recursive: true });
const ed = mod.EDITAL_EXEMPLO;
const meio = ed.indexOf("ANEXO I");
await gerar(new URL("../exemplos/edital-ficticio.pdf", import.meta.url), [ed.slice(0, meio), ed.slice(meio)]);
await gerar(new URL("../exemplos/apostila-portugues.pdf", import.meta.url), mod.APOSTILA_PAGINAS);
