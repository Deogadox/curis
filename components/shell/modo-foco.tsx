"use client";

import { Eye, EyeOff } from "lucide-react";
import { createContext, useContext, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const Ctx = createContext<{ foco: boolean; alternar: () => void }>({ foco: false, alternar: () => {} });

export function ProvedorFoco({ padrao, children }: { padrao: boolean; children: React.ReactNode }) {
  const [foco, setFoco] = useState(padrao);
  useEffect(() => {
    try {
      const s = localStorage.getItem("curis-foco");
      if (s !== null) setFoco(s === "1");
    } catch {}
  }, []);
  const alternar = () =>
    setFoco((f) => {
      try {
        localStorage.setItem("curis-foco", f ? "0" : "1");
      } catch {}
      return !f;
    });
  return (
    <Ctx.Provider value={{ foco, alternar }}>
      <div className={cn(foco && "foco-ativo")}>{children}</div>
    </Ctx.Provider>
  );
}

export function useFoco() {
  return useContext(Ctx);
}

export function BotaoFoco() {
  const { foco, alternar } = useFoco();
  return (
    <button onClick={alternar} className="flex items-center gap-1.5 rounded-full border-2 border-tinta/60 px-3 py-1 text-xs font-semibold hover:border-tinta" aria-pressed={foco}>
      {foco ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
      {foco ? "Sair do foco" : "Modo foco"}
    </button>
  );
}
