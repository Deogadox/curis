import { redirect } from "next/navigation";
import { getPerfil } from "@/lib/dados";
import { requireUser } from "@/lib/supabase/server";
import { WizardOnboarding } from "./wizard";

export const metadata = { title: "Primeiros passos" };

export default async function OnboardingPage() {
  const { supabase, user } = await requireUser();
  const perfil = await getPerfil(supabase, user.id);
  if (perfil?.onboarded) redirect("/dashboard");
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <WizardOnboarding sugestaoNick={user.email?.split("@")[0]?.replace(/[^\w.-]/g, "").slice(0, 20) ?? ""} />
    </main>
  );
}
