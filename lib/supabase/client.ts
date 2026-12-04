"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { enviarArquivoDemo } from "@/app/actions/demo";
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigurado } from "@/lib/config";

export function createClient(): SupabaseClient {
  const url = SUPABASE_URL;
  const key = SUPABASE_ANON_KEY;
  if (!supabaseConfigurado() || !url || !key) {
    // modo demonstração: o envio de arquivos passa pelo servidor local
    return {
      storage: {
        from: () => ({
          async upload(caminho: string, arquivo: Blob) {
            const form = new FormData();
            form.append("arquivo", arquivo);
            return enviarArquivoDemo(caminho, form);
          },
        }),
      },
    } as unknown as SupabaseClient;
  }
  return createBrowserClient(url, key);
}
