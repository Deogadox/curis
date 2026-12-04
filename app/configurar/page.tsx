import { supabaseConfigurado } from "@/lib/supabase/server";
import { iaConfigurada } from "@/lib/ia";

export const metadata = { title: "Configuração" };
export const dynamic = "force-dynamic";

export default function ConfigurarPage() {
  const itens = [
    { ok: supabaseConfigurado(), nome: "Supabase", detalhe: "NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY" },
    { ok: iaConfigurada(), nome: "IA (Anthropic)", detalhe: "ANTHROPIC_API_KEY" },
  ];
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-bold">Antes de partir, prepare o mapa</h1>
      <p className="mt-2 text-tinta/75">Faltam algumas chaves no arquivo <code className="font-mono">.env.local</code>. Veja o passo a passo no README.</p>
      <ul className="mt-6 space-y-3">
        {itens.map((i) => (
          <li key={i.nome} className="borda-traco flex items-center justify-between bg-creme p-4">
            <div>
              <p className="font-semibold">{i.nome}</p>
              <p className="font-mono text-xs text-tinta/60">{i.detalhe}</p>
            </div>
            <span className={`carimbo -rotate-6 px-2 text-xs ${i.ok ? "text-musgo" : "text-correcao"}`}>{i.ok ? "ok" : "faltando"}</span>
          </li>
        ))}
      </ul>
      <ol className="mt-8 list-decimal space-y-2 pl-5 text-sm">
        <li>Crie um projeto em supabase.com e rode <code className="font-mono">supabase/migrations/0001_schema.sql</code> no SQL Editor.</li>
        <li>Copie <code className="font-mono">.env.example</code> para <code className="font-mono">.env.local</code> e preencha as chaves.</li>
        <li>Reinicie o servidor (<code className="font-mono">npm run dev</code>).</li>
      </ol>
    </main>
  );
}
