import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient, supabaseConfigurado } from "@/lib/supabase/server";
import { FormLogin } from "./form-login";

export const metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; erro?: string }> }) {
  await connection();
  if (!supabaseConfigurado()) redirect("/configurar");
  const { next, erro } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (data.user) redirect(next ?? "/dashboard");

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <Link href="/" className="mb-6 text-center font-titulo text-3xl font-bold">
        Curis
      </Link>
      <div className="borda-traco bg-creme p-6 shadow-papel" style={{ backgroundImage: "var(--grain)" }}>
        <h1 className="text-2xl font-semibold">Abra o seu mapa</h1>
        <p className="mt-1 text-sm text-tinta/70">Entre ou crie sua conta para começar a jornada.</p>
        {erro && <p className="mt-3 text-sm text-correcao">Não foi possível concluir o login. Tente de novo.</p>}
        <FormLogin next={next ?? "/dashboard"} />
      </div>
    </main>
  );
}
