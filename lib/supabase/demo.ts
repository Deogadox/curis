import "server-only";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { SupabaseClient, User } from "@supabase/supabase-js";

/**
 * MODO DEMONSTRAÇÃO
 * Quando as variáveis do Supabase não existem, o app usa este banco local em
 * arquivo (.curis-demo/), que imita a parte da API do Supabase usada pelo app.
 * Serve para testar tudo no navegador sem criar conta nenhuma. Um único usuário.
 */

export const DEMO_USER = {
  id: "00000000-0000-4000-8000-00000000d3e0",
  email: "demo@curis.local",
  app_metadata: {},
  user_metadata: {},
  aud: "authenticated",
  created_at: "2026-01-01T00:00:00Z",
} as unknown as User;

type Linha = Record<string, any>;
type Banco = Record<string, Linha[]>;

const PASTA = path.join(process.cwd(), ".curis-demo");
const ARQUIVO = path.join(PASTA, "dados.json");
const PASTA_ARQUIVOS = path.join(PASTA, "arquivos");

function hojeBR() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

const DEFAULTS: Record<string, () => Linha> = {
  profiles: () => ({
    nickname: null, avatar: { forma: "escudo", cor: "#C96F3B", simbolo: "pena", moldura: "simples" }, concurso_alvo: null, cargo: null, banca: null,
    data_prova: null, horas_dia: 2, nivel_atual: "iniciante", xp: 0, moedas: 0, streak_atual: 0, streak_max: 0, ultimo_dia_estudo: null,
    titulo: null, tema: "pergaminho", modo_foco: false, onboarded: false,
  }),
  concursos: () => ({ orgao: null, cargo: null, banca: null, data_prova: null, salario: null, vagas: null, edital_texto: null, edital_path: null, ativo: true }),
  disciplinas: () => ({ peso: 1, num_questoes: null, ordem: 0 }),
  topicos: () => ({ ordem: 0, concluido: false, concluido_em: null }),
  materiais: () => ({ concurso_id: null, disciplina_id: null, topico_id: null, url: null, storage_path: null, paginas: [], total_caracteres: 0, status: "pronto", erro: null }),
  questoes: () => ({
    concurso_id: null, disciplina_id: null, topico_id: null, material_id: null, banca: "MULTIPLA", dificuldade: "medio", alternativas: [],
    explicacoes_alternativas: {}, fonte_trecho: null, fonte_pagina: null, favorita: false, denunciada: false, denuncia_motivo: null, editada: false,
  }),
  tentativas_questoes: () => ({ topico_id: null, disciplina_id: null, simulado_id: null, tempo_seg: 0 }),
  flashcards: () => ({ disciplina_id: null, topico_id: null, material_id: null, fonte_pagina: null }),
  resumos: () => ({ fontes: [] }),
  revisoes: () => ({ topico_id: null, etapa: 0, facilidade: 2.5, ultima_em: null, ativa: true }),
  simulados: () => ({
    concurso_id: null, questao_ids: [], duracao_min: 60, status: "em_andamento", respostas: {}, tempo_gasto_seg: 0, acertos: null, total: null,
    resultado: null, iniciado_em: new Date().toISOString(), finalizado_em: null,
  }),
  planos_estudo: () => ({ itens: [], gerado_em: new Date().toISOString() }),
  sessoes_estudo: () => ({ topico_id: null, atividade: "estudo", dia: hojeBR() }),
  xp_eventos: () => ({ xp: 0, moedas: 0, referencia: null, dia: hojeBR() }),
  conquistas: () => ({ desbloqueada_em: new Date().toISOString() }),
  missoes: () => ({ resgatada_em: new Date().toISOString() }),
  inventario: () => ({ comprado_em: new Date().toISOString() }),
  amizades: () => ({}),
};

const UNICOS: Record<string, string[][]> = {
  profiles: [["id"], ["nickname"]],
  conquistas: [["user_id", "codigo"]],
  missoes: [["user_id", "codigo", "periodo"]],
  inventario: [["user_id", "item_codigo"]],
  amizades: [["user_id", "amigo_id"]],
  revisoes: [["user_id", "item_tipo", "item_id"]],
  planos_estudo: [["user_id", "concurso_id", "semana_inicio"]],
};

// ao apagar uma linha de [tabela]: [tabela filha, coluna, ação]
const APAGAR: Record<string, [string, string, "cascade" | "null"][]> = {
  concursos: [["disciplinas", "concurso_id", "cascade"], ["materiais", "concurso_id", "cascade"], ["questoes", "concurso_id", "cascade"], ["simulados", "concurso_id", "cascade"], ["planos_estudo", "concurso_id", "cascade"]],
  disciplinas: [["topicos", "disciplina_id", "cascade"], ["materiais", "disciplina_id", "null"], ["questoes", "disciplina_id", "null"], ["flashcards", "disciplina_id", "null"], ["tentativas_questoes", "disciplina_id", "null"]],
  topicos: [["resumos", "topico_id", "cascade"], ["materiais", "topico_id", "null"], ["questoes", "topico_id", "null"], ["flashcards", "topico_id", "null"], ["revisoes", "topico_id", "null"], ["tentativas_questoes", "topico_id", "null"], ["sessoes_estudo", "topico_id", "null"]],
  questoes: [["tentativas_questoes", "questao_id", "cascade"]],
  materiais: [["questoes", "material_id", "null"], ["flashcards", "material_id", "null"]],
};

const SINGULAR: Record<string, string> = { concursos: "concurso", disciplinas: "disciplina", topicos: "topico", materiais: "material", questoes: "questao", flashcards: "flashcard", simulados: "simulado" };

const g = globalThis as unknown as { __curisDemo?: Banco };
function banco(): Banco {
  if (!g.__curisDemo) {
    g.__curisDemo = existsSync(ARQUIVO) ? JSON.parse(readFileSync(ARQUIVO, "utf8")) : {};
  }
  return g.__curisDemo!;
}
function tabela(nome: string) {
  const b = banco();
  b[nome] ??= [];
  return b[nome];
}
function salvar() {
  mkdirSync(PASTA, { recursive: true });
  writeFileSync(ARQUIVO, JSON.stringify(banco()));
}

function erro(message: string, code = "DEMO") {
  return { message, code, details: "", hint: "" };
}

function novaLinha(nome: string, dados: Linha): Linha {
  return { id: randomUUID(), created_at: new Date().toISOString(), ...(DEFAULTS[nome]?.() ?? {}), ...structuredClone(dados) };
}

function violaUnico(nome: string, linha: Linha, ignorar?: Linha) {
  for (const cols of UNICOS[nome] ?? []) {
    if (cols.some((c) => linha[c] === null || linha[c] === undefined)) continue;
    if (tabela(nome).some((r) => r !== ignorar && cols.every((c) => r[c] === linha[c]))) return true;
  }
  return false;
}

function apagarLinhas(nome: string, linhas: Linha[]) {
  const ids = new Set(linhas.map((l) => l.id));
  banco()[nome] = tabela(nome).filter((r) => !linhas.includes(r));
  for (const [filha, col, acao] of APAGAR[nome] ?? []) {
    const afetadas = tabela(filha).filter((r) => ids.has(r[col]));
    if (acao === "cascade") apagarLinhas(filha, afetadas);
    else afetadas.forEach((r) => (r[col] = null));
  }
}

// ------------------------------------------------------------ SELECT com relações

type Campo = { tipo: "todos" } | { tipo: "coluna"; nome: string } | { tipo: "relacao"; nome: string; campos: Campo[] };

function dividir(s: string) {
  const partes: string[] = [];
  let nivel = 0, atual = "";
  for (const ch of s) {
    if (ch === "(") nivel++;
    if (ch === ")") nivel--;
    if (ch === "," && nivel === 0) {
      partes.push(atual.trim());
      atual = "";
    } else atual += ch;
  }
  if (atual.trim()) partes.push(atual.trim());
  return partes;
}

function parse(sel: string): Campo[] {
  return dividir(sel || "*").map((p) => {
    if (p === "*") return { tipo: "todos" } as const;
    const m = p.match(/^(\w+)\((.*)\)$/s);
    if (m) return { tipo: "relacao", nome: m[1], campos: parse(m[2]) } as const;
    return { tipo: "coluna", nome: p } as const;
  });
}

function projetar(nome: string, linha: Linha, campos: Campo[], ordensRel: Map<string, { col: string; asc: boolean }>): Linha {
  const out: Linha = {};
  for (const c of campos) {
    if (c.tipo === "todos") Object.assign(out, structuredClone(linha));
    else if (c.tipo === "coluna") out[c.nome] = structuredClone(linha[c.nome] ?? null);
    else {
      const fk = `${SINGULAR[c.nome] ?? c.nome.replace(/s$/, "")}_id`;
      if (fk in linha) {
        const alvo = tabela(c.nome).find((r) => r.id === linha[fk]);
        out[c.nome] = alvo ? projetar(c.nome, alvo, c.campos, ordensRel) : null;
      } else {
        const fkFilho = `${SINGULAR[nome] ?? nome.replace(/s$/, "")}_id`;
        let filhos = tabela(c.nome).filter((r) => r[fkFilho] === linha.id);
        const ord = ordensRel.get(c.nome);
        if (ord) filhos = ordenar(filhos, ord.col, ord.asc);
        out[c.nome] = filhos.map((f) => projetar(c.nome, f, c.campos, ordensRel));
      }
    }
  }
  return out;
}

function ordenar(linhas: Linha[], col: string, asc: boolean) {
  return [...linhas].sort((a, b) => {
    const x = a[col], y = b[col];
    if (x === y) return 0;
    if (x === null || x === undefined) return 1;
    if (y === null || y === undefined) return -1;
    return (x < y ? -1 : 1) * (asc ? 1 : -1);
  });
}

// ------------------------------------------------------------ Query builder

type Filtro = (r: Linha) => boolean;

class Consulta implements PromiseLike<any> {
  private filtros: Filtro[] = [];
  private op: "select" | "insert" | "update" | "upsert" | "delete" = "select";
  private sel: string | null = null;
  private retornar = false;
  private dados: any;
  private conflito: string[] = [];
  private ordens: { col: string; asc: boolean }[] = [];
  private ordensRel = new Map<string, { col: string; asc: boolean }>();
  private lim: number | null = null;
  private modo: "lista" | "single" | "maybe" = "lista";
  private contar = false;
  private head = false;

  constructor(private nome: string) {}

  select(sel = "*", opts?: { count?: string; head?: boolean }) {
    this.sel = sel;
    if (this.op !== "select") this.retornar = true;
    if (opts?.count) this.contar = true;
    if (opts?.head) this.head = true;
    return this;
  }
  insert(d: any) { this.op = "insert"; this.dados = d; return this; }
  update(d: any) { this.op = "update"; this.dados = d; return this; }
  upsert(d: any, o?: { onConflict?: string }) { this.op = "upsert"; this.dados = d; this.conflito = (o?.onConflict ?? "id").split(","); return this; }
  delete() { this.op = "delete"; return this; }
  eq(c: string, v: any) { this.filtros.push((r) => r[c] === v); return this; }
  neq(c: string, v: any) { this.filtros.push((r) => r[c] !== v); return this; }
  in(c: string, v: any[]) { const s = new Set(v); this.filtros.push((r) => s.has(r[c])); return this; }
  gt(c: string, v: any) { this.filtros.push((r) => r[c] !== null && r[c] > v); return this; }
  gte(c: string, v: any) { this.filtros.push((r) => r[c] !== null && r[c] >= v); return this; }
  lt(c: string, v: any) { this.filtros.push((r) => r[c] !== null && r[c] < v); return this; }
  lte(c: string, v: any) { this.filtros.push((r) => r[c] !== null && r[c] <= v); return this; }
  order(c: string, o?: { ascending?: boolean; referencedTable?: string }) {
    const ord = { col: c, asc: o?.ascending ?? true };
    if (o?.referencedTable) this.ordensRel.set(o.referencedTable, ord);
    else this.ordens.push(ord);
    return this;
  }
  limit(n: number) { this.lim = n; return this; }
  single() { this.modo = "single"; return this; }
  maybeSingle() { this.modo = "maybe"; return this; }

  then<A = any, B = never>(ok?: ((v: any) => A | PromiseLike<A>) | null, falha?: ((e: any) => B | PromiseLike<B>) | null) {
    return Promise.resolve().then(() => this.executar()).then(ok, falha);
  }

  private executar() {
    const t = tabela(this.nome);
    const casa = (r: Linha) => this.filtros.every((f) => f(r));
    let afetadas: Linha[] = [];

    if (this.op === "insert" || this.op === "upsert") {
      const lista = (Array.isArray(this.dados) ? this.dados : [this.dados]) as Linha[];
      for (const d of lista) {
        const existente = this.op === "upsert" ? t.find((r) => this.conflito.every((c) => r[c] === d[c])) : undefined;
        if (existente) {
          Object.assign(existente, structuredClone(d));
          afetadas.push(existente);
        } else {
          const linha = novaLinha(this.nome, d);
          if (violaUnico(this.nome, linha)) return { data: null, error: erro("duplicate key value violates unique constraint", "23505"), count: null };
          t.push(linha);
          afetadas.push(linha);
        }
      }
      salvar();
      if (!this.retornar) return { data: null, error: null, count: null };
    } else if (this.op === "update") {
      afetadas = t.filter(casa);
      for (const r of afetadas) {
        const novo = { ...r, ...structuredClone(this.dados) };
        if (violaUnico(this.nome, novo, r)) return { data: null, error: erro("duplicate key value violates unique constraint", "23505"), count: null };
        Object.assign(r, structuredClone(this.dados));
      }
      salvar();
      if (!this.retornar) return { data: null, error: null, count: null };
    } else if (this.op === "delete") {
      afetadas = t.filter(casa);
      const copia = structuredClone(afetadas);
      apagarLinhas(this.nome, afetadas);
      salvar();
      afetadas = copia;
      if (!this.retornar) return { data: null, error: null, count: null };
    } else {
      afetadas = t.filter(casa);
    }

    for (const o of [...this.ordens].reverse()) afetadas = ordenar(afetadas, o.col, o.asc);
    const count = this.contar ? afetadas.length : null;
    if (this.head) return { data: null, error: null, count };
    if (this.lim !== null) afetadas = afetadas.slice(0, this.lim);
    const campos = parse(this.sel ?? "*");
    const data = afetadas.map((r) => projetar(this.nome, r, campos, this.ordensRel));

    if (this.modo === "single") {
      if (data.length !== 1) return { data: null, error: erro("JSON object requested, multiple (or no) rows returned", "PGRST116"), count };
      return { data: data[0], error: null, count };
    }
    if (this.modo === "maybe") return { data: data[0] ?? null, error: null, count };
    return { data, error: null, count };
  }
}

// ------------------------------------------------------------ RPCs usadas pelo app

function rpc(nome: string, args: Record<string, any>) {
  if (nome === "ranking_semanal") {
    const inicio = args.inicio as string;
    const fim = new Date(new Date(inicio + "T12:00:00Z").getTime() + 7 * 86400000).toISOString().slice(0, 10);
    const amigos = new Set(tabela("amizades").filter((a) => a.user_id === DEMO_USER.id).map((a) => a.amigo_id));
    const linhas = tabela("profiles")
      .filter((p) => p.onboarded && (!args.apenas_amigos || p.id === DEMO_USER.id || amigos.has(p.id)))
      .map((p) => ({
        user_id: p.id,
        nickname: p.nickname,
        avatar: p.avatar,
        titulo: p.titulo,
        xp_semana: tabela("xp_eventos").filter((e) => e.user_id === p.id && e.dia >= inicio && e.dia < fim && e.xp > 0).reduce((s, e) => s + e.xp, 0),
        nivel_xp: p.xp,
      }))
      .sort((a, b) => b.xp_semana - a.xp_semana || b.nivel_xp - a.nivel_xp);
    return { data: linhas, error: null };
  }
  if (nome === "buscar_perfil_por_nickname") {
    const p = tabela("profiles").find((x) => x.nickname && x.nickname.toLowerCase() === String(args.nick).toLowerCase());
    return { data: p ? [{ id: p.id, nickname: p.nickname }] : [], error: null };
  }
  return { data: null, error: erro(`Função ${nome} não existe no modo demonstração`) };
}

// ------------------------------------------------------------ Storage em arquivos locais

function caminhoSeguro(p: string) {
  const alvo = path.join(PASTA_ARQUIVOS, p);
  if (!alvo.startsWith(PASTA_ARQUIVOS + path.sep)) throw new Error("Caminho inválido");
  return alvo;
}

export async function salvarArquivoDemo(p: string, conteudo: ArrayBuffer) {
  const alvo = caminhoSeguro(p);
  mkdirSync(path.dirname(alvo), { recursive: true });
  writeFileSync(alvo, Buffer.from(conteudo));
}

const storage = {
  from: () => ({
    async upload(p: string, arquivo: Blob | ArrayBuffer) {
      const buf = arquivo instanceof Blob ? await arquivo.arrayBuffer() : arquivo;
      await salvarArquivoDemo(p, buf);
      return { data: { path: p }, error: null };
    },
    async download(p: string) {
      try {
        return { data: new Blob([readFileSync(caminhoSeguro(p))]), error: null };
      } catch {
        return { data: null, error: erro("Arquivo não encontrado") };
      }
    },
    async remove(ps: string[]) {
      for (const p of ps) {
        try { rmSync(caminhoSeguro(p), { force: true }); } catch {}
      }
      return { data: null, error: null };
    },
  }),
};

const auth = {
  async getUser() {
    garantirPerfil();
    return { data: { user: DEMO_USER }, error: null };
  },
  async signOut() { return { error: null }; },
  async exchangeCodeForSession() { return { data: {}, error: null }; },
};

function garantirPerfil() {
  if (!tabela("profiles").some((p) => p.id === DEMO_USER.id)) {
    tabela("profiles").push(novaLinha("profiles", { id: DEMO_USER.id }));
    salvar();
  }
}

export function criarClienteDemo(): SupabaseClient {
  garantirPerfil();
  return {
    from: (nome: string) => new Consulta(nome),
    rpc: async (nome: string, args: Record<string, any> = {}) => rpc(nome, args),
    storage,
    auth,
  } as unknown as SupabaseClient;
}
