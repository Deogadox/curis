import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { criarClienteDemo, DEMO_USER } from "./demo";

import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigurado } from "@/lib/config";

export { supabaseConfigurado };

/** Sem as variáveis do Supabase, o app roda em modo demonstração (banco local em .curis-demo/). */
export function modoDemo() {
  return !supabaseConfigurado();
}

export async function createClient() {
  if (modoDemo()) return criarClienteDemo();
  const cookieStore = await cookies();
  return createServerClient(
    SUPABASE_URL!,
    SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // chamado de um Server Component: o proxy renova a sessão
          }
        },
      },
    },
  );
}

/** Retorna supabase + usuário logado, ou redireciona para /login. */
export async function requireUser() {
  await connection(); // sempre dinâmico (sessão do usuário)
  if (modoDemo()) return { supabase: criarClienteDemo(), user: DEMO_USER };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}
