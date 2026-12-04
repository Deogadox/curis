const TZ = "America/Sao_Paulo";

/** Data de hoje (YYYY-MM-DD) no fuso de Brasília. */
export function hojeBR(base = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(base);
}

export function addDias(dia: string, n: number): string {
  const d = new Date(dia + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function diffDias(a: string, b: string): number {
  return Math.round((new Date(a + "T12:00:00Z").getTime() - new Date(b + "T12:00:00Z").getTime()) / 86400000);
}

/** Segunda-feira da semana do dia informado. */
export function inicioSemana(dia: string = hojeBR()): string {
  const d = new Date(dia + "T12:00:00Z");
  const dow = (d.getUTCDay() + 6) % 7; // 0 = segunda
  return addDias(dia, -dow);
}

export function semanaISO(dia: string = hojeBR()): string {
  const d = new Date(dia + "T12:00:00Z");
  const dow = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - dow + 3);
  const primeiraQuinta = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const semana = 1 + Math.round(((d.getTime() - primeiraQuinta.getTime()) / 86400000 - 3 + ((primeiraQuinta.getUTCDay() + 6) % 7)) / 7);
  return `${d.getUTCFullYear()}-W${String(semana).padStart(2, "0")}`;
}

export function formatarData(dia: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short" }) {
  if (!dia) return "—";
  return new Date(dia.length === 10 ? dia + "T12:00:00Z" : dia).toLocaleDateString("pt-BR", { timeZone: "UTC", ...opts });
}

export function nomeDiaSemana(dia: string) {
  return new Date(dia + "T12:00:00Z").toLocaleDateString("pt-BR", { weekday: "short", timeZone: "UTC" }).replace(".", "");
}
