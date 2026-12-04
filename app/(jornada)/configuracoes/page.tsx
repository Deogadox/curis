import { getPerfil } from "@/lib/dados";
import { iaConfigurada, MODELO } from "@/lib/ia";
import { requireUser } from "@/lib/supabase/server";
import { FormConfig } from "./form";

export const metadata = { title: "Ajustes" };

export default async function ConfiguracoesPage() {
  const { supabase, user } = await requireUser();
  const perfil = await getPerfil(supabase, user.id);
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-3xl font-bold">Ajustes</h1>
      <FormConfig
        inicial={{ horas_dia: Number(perfil.horas_dia), data_prova: perfil.data_prova ?? "", banca: perfil.banca ?? "", modo_foco: perfil.modo_foco, nickname: perfil.nickname ?? "" }}
      />
      <div className="rounded-xl border-2 border-dashed border-tinta/30 p-4 text-sm">
        <p><strong>Conta:</strong> {user.email}</p>
        <p className="mt-1"><strong>IA:</strong> {iaConfigurada() ? `ativa (${MODELO})` : "não configurada (ANTHROPIC_API_KEY)"}</p>
      </div>
      <form action="/auth/sair" method="post">
        <button className="text-sm font-semibold text-correcao underline">Sair da conta</button>
      </form>
    </div>
  );
}
