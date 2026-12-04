"use server";

import { modoDemo } from "@/lib/supabase/server";
import { DEMO_USER, salvarArquivoDemo } from "@/lib/supabase/demo";

/** Modo demonstração: recebe o arquivo pelo servidor e guarda em .curis-demo/arquivos. */
export async function enviarArquivoDemo(caminho: string, form: FormData) {
  if (!modoDemo()) return { error: { message: "Disponível só no modo demonstração." } };
  if (!caminho.startsWith(DEMO_USER.id + "/") || caminho.includes("..")) return { error: { message: "Caminho inválido." } };
  const arquivo = form.get("arquivo");
  if (!(arquivo instanceof Blob)) return { error: { message: "Arquivo ausente." } };
  await salvarArquivoDemo(caminho, await arquivo.arrayBuffer());
  return { error: null };
}
