"use client";

import { useEffect, useRef } from "react";
import { registrarTempo } from "@/app/actions/estudo";

/** Conta o tempo com a aba visível e grava a cada minuto e ao sair da tela. */
export function useTempoEstudo(topicoId: string | null, atividade: string, ativo = true) {
  const acumulado = useRef(0);
  useEffect(() => {
    if (!ativo) return;
    let ultimo = Date.now();
    const tick = setInterval(() => {
      const agora = Date.now();
      if (document.visibilityState === "visible") acumulado.current += (agora - ultimo) / 1000;
      ultimo = agora;
      if (acumulado.current >= 60) {
        const s = acumulado.current;
        acumulado.current = 0;
        registrarTempo(s, topicoId, atividade).catch(() => {});
      }
    }, 5000);
    return () => {
      clearInterval(tick);
      const s = acumulado.current + (document.visibilityState === "visible" ? (Date.now() - ultimo) / 1000 : 0);
      acumulado.current = 0;
      if (s >= 5) registrarTempo(s, topicoId, atividade).catch(() => {});
    };
  }, [topicoId, atividade, ativo]);
}
