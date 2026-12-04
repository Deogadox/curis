import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function pct(acertos: number, total: number) {
  return total ? Math.round((100 * acertos) / total) : 0;
}

export function numero(n: number) {
  return n.toLocaleString("pt-BR");
}
