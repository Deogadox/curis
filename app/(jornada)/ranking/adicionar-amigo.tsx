"use client";

import { useState, useTransition } from "react";
import { adicionarAmigo } from "@/app/actions/gamificacao";
import { Botao } from "@/components/ui/botao";
import { Input } from "@/components/ui/campos";

export function AdicionarAmigo() {
  const [nick, setNick] = useState("");
  const [msg, setMsg] = useState<{ erro?: string; ok?: string } | null>(null);
  const [pendente, start] = useTransition();
  return (
    <form
      className="flex flex-wrap gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await adicionarAmigo(nick);
          setMsg(r);
          if (r.ok) setNick("");
        });
      }}
    >
      <Input className="max-w-xs" value={nick} onChange={(e) => setNick(e.target.value)} placeholder="nickname do amigo" />
      <Botao disabled={pendente || nick.length < 3}>Adicionar</Botao>
      {msg && <p className={`w-full text-sm ${msg.erro ? "text-correcao" : "text-musgo"}`}>{msg.erro ?? msg.ok}</p>}
    </form>
  );
}
