import { addDias, hojeBR } from "./datas";

/** Escada de intervalos pedida: 1, 3, 7, 15 e 30 dias. */
export const ESCADA = [1, 3, 7, 15, 30];

export type EstadoRevisao = { etapa: number; facilidade: number };

/**
 * SM-2 adaptado: a qualidade (0–5) ajusta a facilidade como no Anki/SM-2,
 * e o intervalo segue a escada 1-3-7-15-30. Errou (q < 3) volta para 1 dia.
 * Depois dos 30 dias, o intervalo cresce com a facilidade.
 */
export function proximaRevisao(estado: EstadoRevisao | null, qualidade: number, hoje = hojeBR()) {
  const atual = estado ?? { etapa: -1, facilidade: 2.5 };
  let facilidade = atual.facilidade + (0.1 - (5 - qualidade) * (0.08 + (5 - qualidade) * 0.02));
  facilidade = Math.max(1.3, Math.min(3, facilidade));

  let etapa: number;
  if (qualidade < 3) etapa = 0;
  else if (qualidade === 5 && atual.etapa >= 0) etapa = atual.etapa + 2;
  else etapa = atual.etapa + 1;

  const dias = etapa < ESCADA.length ? ESCADA[etapa] : Math.round(30 * Math.pow(facilidade, etapa - ESCADA.length + 1));
  return { etapa, facilidade: Number(facilidade.toFixed(2)), proxima_em: addDias(hoje, dias), dias };
}
