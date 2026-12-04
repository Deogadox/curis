import Link from "next/link";
import { redirect } from "next/navigation";
import { BotaoFoco, ProvedorFoco } from "@/components/shell/modo-foco";
import { getPerfil } from "@/lib/dados";
import { requireUser } from "@/lib/supabase/server";

const ABAS = [
  { href: "/estudar", nome: "Estudar" },
  { href: "/questoes", nome: "Questões" },
  { href: "/flashcards", nome: "Flashcards" },
  { href: "/revisao", nome: "Revisão" },
  { href: "/simulado", nome: "Simulado" },
];

export default async function LayoutCaderno({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await requireUser();
  const perfil = await getPerfil(supabase, user.id);
  if (!perfil?.onboarded) redirect("/onboarding");

  return (
    <ProvedorFoco padrao={perfil.modo_foco}>
      <div className="min-h-dvh papel-caderno" data-tema={perfil.tema}>
        <header className="esconder-no-foco border-b-2 border-tinta/15 bg-creme/90">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-2.5 pl-12 sm:pl-14">
            <Link href="/dashboard" className="font-titulo text-lg font-bold">
              ← Mapa
            </Link>
            <nav className="hidden gap-4 text-sm sm:flex">
              {ABAS.map((a) => (
                <Link key={a.href} href={a.href} className="text-tinta/70 hover:text-tinta hover:underline hover:underline-offset-4">
                  {a.nome}
                </Link>
              ))}
            </nav>
            <BotaoFoco />
          </div>
        </header>
        <div className="foco-only fixed right-3 top-3 z-40 hidden [.foco-ativo_&]:block">
          <BotaoFoco />
        </div>
        <main className="mx-auto w-full max-w-4xl px-4 py-6 pl-12 sm:pl-14">{children}</main>
      </div>
    </ProvedorFoco>
  );
}
