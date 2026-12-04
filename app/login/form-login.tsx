"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Botao } from "@/components/ui/botao";
import { Campo, Input } from "@/components/ui/campos";
import { createClient } from "@/lib/supabase/client";

export function FormLogin({ next }: { next: string }) {
  const router = useRouter();
  const [modo, setModo] = useState<"entrar" | "cadastrar">("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [msg, setMsg] = useState<{ tipo: "erro" | "ok"; texto: string } | null>(null);
  const [carregando, setCarregando] = useState(false);
  const supabase = createClient();
  const site = process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== "undefined" ? window.location.origin : "");

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setCarregando(true);
    setMsg(null);
    if (modo === "entrar") {
      const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
      if (error) setMsg({ tipo: "erro", texto: error.message === "Invalid login credentials" ? "E-mail ou senha incorretos." : error.message });
      else {
        router.push(next);
        router.refresh();
      }
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: senha,
        options: { emailRedirectTo: `${site}/auth/callback?next=/onboarding` },
      });
      if (error) setMsg({ tipo: "erro", texto: error.message });
      else if (data.session) {
        router.push("/onboarding");
        router.refresh();
      } else setMsg({ tipo: "ok", texto: "Conta criada! Confirme pelo link que enviamos ao seu e-mail." });
    }
    setCarregando(false);
  }

  async function google() {
    await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${site}/auth/callback?next=${encodeURIComponent(next)}` } });
  }

  return (
    <div className="mt-5 space-y-4">
      <Botao type="button" variante="contorno" className="w-full" onClick={google}>
        <svg viewBox="0 0 24 24" aria-hidden>
          <path fill="#1E2A3A" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z" />
          <path fill="#4A6741" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" />
          <path fill="#D9A441" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2L6.4 14z" />
          <path fill="#B3402E" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10C7.2 7.8 9.4 6 12 6z" />
        </svg>
        Continuar com Google
      </Botao>
      <div className="flex items-center gap-3 text-xs text-tinta/50">
        <span className="h-px flex-1 border-t-2 border-dashed border-tinta/25" /> ou com e-mail <span className="h-px flex-1 border-t-2 border-dashed border-tinta/25" />
      </div>
      <form onSubmit={enviar} className="space-y-3">
        <Campo rotulo="E-mail">
          <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </Campo>
        <Campo rotulo="Senha" dica={modo === "cadastrar" ? "Mínimo de 6 caracteres." : undefined}>
          <Input type="password" required minLength={6} value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete={modo === "entrar" ? "current-password" : "new-password"} />
        </Campo>
        {msg && <p className={msg.tipo === "erro" ? "text-sm text-correcao" : "text-sm text-musgo"}>{msg.texto}</p>}
        <Botao type="submit" variante="terracota" className="w-full" disabled={carregando}>
          {carregando ? "Aguarde…" : modo === "entrar" ? "Entrar" : "Criar conta"}
        </Botao>
      </form>
      <p className="text-center text-sm">
        {modo === "entrar" ? "Ainda não tem conta?" : "Já tem conta?"}{" "}
        <button type="button" className="font-semibold text-terracota underline underline-offset-4" onClick={() => setModo(modo === "entrar" ? "cadastrar" : "entrar")}>
          {modo === "entrar" ? "Cadastre-se" : "Entrar"}
        </button>
      </p>
    </div>
  );
}
