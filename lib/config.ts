/** Valores de exemplo do .env.example contam como "não preenchido". */
function preenchido(v: string | undefined) {
  return Boolean(v && !/SEU-PROJETO|sua-chave|^sk-ant-\.\.\.$/.test(v));
}

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Sem Supabase preenchido, o app roda em modo demonstração. */
export function supabaseConfigurado() {
  return preenchido(SUPABASE_URL) && preenchido(SUPABASE_ANON_KEY);
}

export function chaveIAPreenchida() {
  return preenchido(process.env.ANTHROPIC_API_KEY) || preenchido(process.env.ANTHROPIC_AUTH_TOKEN);
}
