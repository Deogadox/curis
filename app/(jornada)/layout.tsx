import { redirect } from "next/navigation";
import { BarraStatus } from "@/components/shell/barra-status";
import { NavInferior, NavLateral } from "@/components/shell/nav";
import { contarRevisoesHoje, getPerfil } from "@/lib/dados";
import { streakVigente } from "@/lib/gamificacao-server";
import { requireUser } from "@/lib/supabase/server";

export default async function LayoutJornada({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await requireUser();
  const perfil = await getPerfil(supabase, user.id);
  if (!perfil?.onboarded) redirect("/onboarding");
  const revisoesHoje = await contarRevisoesHoje(supabase, user.id);
  const streak = streakVigente(perfil.streak_atual, perfil.ultimo_dia_estudo);

  return (
    <div className="flex min-h-dvh" data-tema={perfil.tema}>
      <NavLateral revisoesHoje={revisoesHoje} />
      <div className="min-w-0 flex-1 pb-20 lg:pb-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b-2 border-dashed border-tinta/25 bg-pergaminho/95 px-4 py-2.5 backdrop-blur-[2px] lg:px-8">
          <span className="font-titulo text-xl font-bold lg:hidden">Curis</span>
          <span className="hidden font-mono text-xs text-tinta/60 lg:block">
            {perfil.titulo ? `${perfil.nickname}, ${perfil.titulo}` : perfil.nickname}
          </span>
          <BarraStatus perfil={perfil} streak={streak} />
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-6 lg:px-8">{children}</main>
      </div>
      <NavInferior revisoesHoje={revisoesHoje} />
    </div>
  );
}
