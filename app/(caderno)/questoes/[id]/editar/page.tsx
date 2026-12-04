import { notFound } from "next/navigation";
import { MiniTrilha } from "@/components/shell/mini-trilha";
import { requireUser } from "@/lib/supabase/server";
import type { Questao } from "@/lib/tipos";
import { FormEditarQuestao } from "./form";

export const metadata = { title: "Editar questão" };

export default async function EditarQuestaoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const { data } = await supabase.from("questoes").select("*").eq("id", id).single();
  if (!data) notFound();
  const q = data as Questao;
  return (
    <div className="space-y-4">
      <MiniTrilha disciplina="Questões" topico="Editar" />
      <h1 className="text-2xl font-bold">Revisar e editar questão</h1>
      {q.denunciada && <p className="text-sm text-correcao">Denúncia: {q.denuncia_motivo}</p>}
      <FormEditarQuestao questao={q} />
    </div>
  );
}
