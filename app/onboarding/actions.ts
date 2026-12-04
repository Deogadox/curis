"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import type { Avatar } from "@/lib/tipos";

export async function salvarOnboarding(dados: {
  nickname: string;
  avatar: Avatar;
  concurso_alvo: string;
  cargo: string;
  banca: string;
  data_prova: string;
  horas_dia: number;
  nivel_atual: string;
}): Promise<{ erro: string } | void> {
  const { supabase, user } = await requireUser();
  const nickname = dados.nickname.trim();
  if (!/^[\p{L}\p{N}_.-]{3,20}$/u.test(nickname)) return { erro: "O nickname deve ter de 3 a 20 letras, números, ponto, hífen ou _." };

  const { error } = await supabase
    .from("profiles")
    .update({
      nickname,
      avatar: dados.avatar,
      concurso_alvo: dados.concurso_alvo || null,
      cargo: dados.cargo || null,
      banca: dados.banca || null,
      data_prova: dados.data_prova || null,
      horas_dia: Math.min(16, Math.max(0.5, dados.horas_dia || 2)),
      nivel_atual: dados.nivel_atual,
      onboarded: true,
    })
    .eq("id", user.id);
  if (error) return { erro: error.code === "23505" ? "Esse nickname já está em uso. Escolha outro." : error.message };
  redirect("/meus-concursos?novo=1");
}
