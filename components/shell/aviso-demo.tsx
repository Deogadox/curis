import { iaConfigurada } from "@/lib/ia";
import { modoDemo } from "@/lib/supabase/server";

/** Faixa no topo quando o app roda sem Supabase (modo demonstração). */
export function AvisoDemo() {
  if (!modoDemo()) return null;
  return (
    <div className="border-b-2 border-dashed border-dourado bg-dourado/20 px-4 py-1.5 text-center text-xs text-tinta/80">
      <strong className="font-mono uppercase tracking-wider text-terra">Modo demonstração</strong>{" "}
      · sem conta, os dados ficam só neste computador (pasta <code className="font-mono">.curis-demo</code>; apague-a para recomeçar).
      {!iaConfigurada() && " Gerar questões, flashcards e ler editais pede a ANTHROPIC_API_KEY; use o Concurso de exemplo."}
    </div>
  );
}
