"use server";

import { revalidatePath } from "next/cache";
import { getConcursoAtivo, getPerfil } from "@/lib/dados";
import { obterPlano } from "@/lib/plano-server";
import { requireUser } from "@/lib/supabase/server";

export async function reajustarPlano() {
  const { supabase, user } = await requireUser();
  const [concurso, perfil] = await Promise.all([getConcursoAtivo(supabase, user.id), getPerfil(supabase, user.id)]);
  if (!concurso) return;
  await obterPlano(supabase, user.id, concurso, perfil, true);
  revalidatePath("/plano");
  revalidatePath("/estudar");
}
