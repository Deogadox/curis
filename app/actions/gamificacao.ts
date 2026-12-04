"use server";

import { revalidatePath } from "next/cache";
import { hojeBR, semanaISO } from "@/lib/datas";
import { LOJA, MISSOES } from "@/lib/gamificacao";
import { progressoMissoes } from "@/lib/gamificacao-server";
import { requireUser } from "@/lib/supabase/server";
import type { Avatar } from "@/lib/tipos";

export async function resgatarMissao(codigo: string): Promise<{ erro?: string }> {
  const { supabase, user } = await requireUser();
  const m = MISSOES.find((x) => x.codigo === codigo);
  if (!m) return { erro: "Missão inválida." };
  const prog = await progressoMissoes(supabase, user.id);
  if (m.valor(prog) < m.meta) return { erro: "Missão ainda não concluída." };
  const periodo = m.tipo === "diaria" ? hojeBR() : semanaISO();
  const { error } = await supabase.from("missoes").insert({ user_id: user.id, codigo, periodo });
  if (error) return { erro: "Você já resgatou esta missão." };
  await supabase.from("xp_eventos").insert({ user_id: user.id, tipo: "missao", xp: m.xp, moedas: m.moedas, referencia: `${codigo}:${periodo}`, dia: hojeBR() });
  const { data: p } = await supabase.from("profiles").select("xp, moedas").eq("id", user.id).single();
  if (p) await supabase.from("profiles").update({ xp: p.xp + m.xp, moedas: p.moedas + m.moedas }).eq("id", user.id);
  revalidatePath("/", "layout");
  return {};
}

export async function comprarItem(codigo: string): Promise<{ erro?: string }> {
  const { supabase, user } = await requireUser();
  const item = LOJA.find((i) => i.codigo === codigo);
  if (!item) return { erro: "Item inválido." };
  const { data: p } = await supabase.from("profiles").select("moedas").eq("id", user.id).single();
  if (!p || p.moedas < item.preco) return { erro: "Moedas insuficientes." };
  const { error } = await supabase.from("inventario").insert({ user_id: user.id, item_codigo: codigo });
  if (error) return { erro: "Você já tem este item." };
  await supabase.from("profiles").update({ moedas: p.moedas - item.preco }).eq("id", user.id);
  await supabase.from("xp_eventos").insert({ user_id: user.id, tipo: "compra", xp: 0, moedas: -item.preco, referencia: codigo, dia: hojeBR() });
  revalidatePath("/", "layout");
  return {};
}

export async function salvarAvatar(avatar: Avatar, titulo: string | null, tema: string) {
  const { supabase, user } = await requireUser();
  const { data: inv } = await supabase.from("inventario").select("item_codigo").eq("user_id", user.id);
  const tem = new Set((inv ?? []).map((i) => i.item_codigo));
  const pode = (tipo: string, valor: string) => {
    const item = LOJA.find((i) => i.tipo === tipo && i.valor === valor);
    return !item || tem.has(item.codigo);
  };
  if (!pode("simbolo", avatar.simbolo) || !pode("moldura", avatar.moldura) || !pode("cor", avatar.cor)) return;
  if (titulo && !pode("titulo", titulo)) return;
  if (tema !== "pergaminho" && !pode("tema", tema)) return;
  await supabase.from("profiles").update({ avatar, titulo, tema }).eq("id", user.id);
  revalidatePath("/", "layout");
}

export async function adicionarAmigo(nickname: string): Promise<{ erro?: string; ok?: string }> {
  const { supabase, user } = await requireUser();
  const { data } = await supabase.rpc("buscar_perfil_por_nickname", { nick: nickname.trim() });
  const amigo = (data as { id: string; nickname: string }[] | null)?.[0];
  if (!amigo) return { erro: "Ninguém com esse nickname." };
  if (amigo.id === user.id) return { erro: "Esse é você." };
  const { error } = await supabase.from("amizades").insert({ user_id: user.id, amigo_id: amigo.id });
  if (error) return { erro: "Vocês já estão na mesma liga de amigos." };
  revalidatePath("/ranking");
  return { ok: `${amigo.nickname} agora está na sua liga de amigos.` };
}

export async function salvarConfiguracoes(d: { horas_dia: number; data_prova: string; banca: string; modo_foco: boolean; nickname: string }): Promise<{ erro?: string }> {
  const { supabase, user } = await requireUser();
  const nick = d.nickname.trim();
  if (!/^[\p{L}\p{N}_.-]{3,20}$/u.test(nick)) return { erro: "Nickname inválido (3 a 20 caracteres)." };
  const { error } = await supabase
    .from("profiles")
    .update({ horas_dia: Math.min(16, Math.max(0.5, d.horas_dia)), data_prova: d.data_prova || null, banca: d.banca || null, modo_foco: d.modo_foco, nickname: nick })
    .eq("id", user.id);
  if (error) return { erro: error.code === "23505" ? "Nickname já em uso." : error.message };
  revalidatePath("/", "layout");
  return {};
}
