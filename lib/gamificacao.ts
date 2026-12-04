// Regras e catálogos da gamificação (puros, usados no servidor e no cliente)

export const XP = {
  questao_certa: 10,
  questao_errada: 2,
  revisao: 5,
  flashcard: 3,
  dia_estudado: 20,
  simulado: 50,
} as const;

export const MOEDAS = {
  questao_certa: 1,
  dia_estudado: 5,
  simulado: 20,
} as const;

/** Nível n exige 50·n·(n−1) XP acumulado: 0, 100, 300, 600, 1000... */
export function xpParaNivel(n: number) {
  return 50 * n * (n - 1);
}
export function nivelDoXp(xp: number) {
  let n = 1;
  while (xp >= xpParaNivel(n + 1)) n++;
  return n;
}
export function progressoNivel(xp: number) {
  const n = nivelDoXp(xp);
  const base = xpParaNivel(n);
  const prox = xpParaNivel(n + 1);
  return { nivel: n, atual: xp - base, necessario: prox - base, pct: (xp - base) / (prox - base) };
}

export const NOMES_NIVEL = [
  "Aprendiz de Edital", "Escudeiro", "Andarilho", "Explorador", "Cartógrafo",
  "Cavaleiro", "Guardião", "Estrategista", "Mestre", "Lenda do Concurso",
];
export function nomeNivel(n: number) {
  return NOMES_NIVEL[Math.min(NOMES_NIVEL.length - 1, Math.floor((n - 1) / 3))];
}

export type Estatisticas = {
  totalQuestoes: number;
  totalAcertos: number;
  streakMax: number;
  simulados: number;
  melhorSimuladoPct: number;
  revisoes: number;
  topicosConcluidos: number;
  materiais: number;
  flashcardsRevisados: number;
};

export type DefConquista = {
  codigo: string;
  nome: string;
  descricao: string;
  simbolo: string; // letra/numeral no selo
  xp: number;
  moedas: number;
  atingida: (e: Estatisticas) => boolean;
};

export const CONQUISTAS: DefConquista[] = [
  { codigo: "primeira_questao", nome: "Primeiro Passo", descricao: "Resolva sua primeira questão", simbolo: "I", xp: 20, moedas: 5, atingida: (e) => e.totalQuestoes >= 1 },
  { codigo: "q100", nome: "Centurião", descricao: "Resolva 100 questões", simbolo: "C", xp: 100, moedas: 30, atingida: (e) => e.totalQuestoes >= 100 },
  { codigo: "q500", nome: "Legião", descricao: "Resolva 500 questões", simbolo: "D", xp: 300, moedas: 80, atingida: (e) => e.totalQuestoes >= 500 },
  { codigo: "acertos50", nome: "Mira Certeira", descricao: "Acerte 50 questões", simbolo: "L", xp: 60, moedas: 15, atingida: (e) => e.totalAcertos >= 50 },
  { codigo: "streak3", nome: "Brasa Acesa", descricao: "3 dias seguidos de estudo", simbolo: "3", xp: 30, moedas: 10, atingida: (e) => e.streakMax >= 3 },
  { codigo: "streak7", nome: "Fogueira da Semana", descricao: "7 dias seguidos de estudo", simbolo: "7", xp: 100, moedas: 30, atingida: (e) => e.streakMax >= 7 },
  { codigo: "streak30", nome: "Chama Eterna", descricao: "30 dias seguidos de estudo", simbolo: "30", xp: 500, moedas: 150, atingida: (e) => e.streakMax >= 30 },
  { codigo: "simulado1", nome: "Portões do Castelo", descricao: "Conclua seu primeiro simulado", simbolo: "S", xp: 50, moedas: 15, atingida: (e) => e.simulados >= 1 },
  { codigo: "simulado90", nome: "Rei do Castelo", descricao: "Tire 90% ou mais em um simulado", simbolo: "90", xp: 200, moedas: 60, atingida: (e) => e.melhorSimuladoPct >= 90 },
  { codigo: "revisor", nome: "Construtor de Pontes", descricao: "Faça 50 revisões", simbolo: "R", xp: 80, moedas: 20, atingida: (e) => e.revisoes >= 50 },
  { codigo: "topicos10", nome: "Desbravador", descricao: "Conclua 10 tópicos do edital", simbolo: "X", xp: 120, moedas: 30, atingida: (e) => e.topicosConcluidos >= 10 },
  { codigo: "biblioteca", nome: "Bibliotecário", descricao: "Envie 3 materiais de estudo", simbolo: "B", xp: 40, moedas: 10, atingida: (e) => e.materiais >= 3 },
];

export type ProgressoMissao = {
  questoesHoje: number;
  acertosHoje: number;
  revisoesHoje: number;
  flashcardsHoje: number;
  minutosHoje: number;
  questoesSemana: number;
  diasEstudadosSemana: number;
  simuladosSemana: number;
  revisoesSemana: number;
};

export type DefMissao = {
  codigo: string;
  tipo: "diaria" | "semanal";
  nome: string;
  meta: number;
  xp: number;
  moedas: number;
  valor: (p: ProgressoMissao) => number;
};

export const MISSOES: DefMissao[] = [
  { codigo: "d_questoes", tipo: "diaria", nome: "Resolver 20 questões", meta: 20, xp: 40, moedas: 8, valor: (p) => p.questoesHoje },
  { codigo: "d_acertos", tipo: "diaria", nome: "Acertar 10 questões", meta: 10, xp: 30, moedas: 6, valor: (p) => p.acertosHoje },
  { codigo: "d_revisao", tipo: "diaria", nome: "Fazer 5 revisões", meta: 5, xp: 25, moedas: 5, valor: (p) => p.revisoesHoje },
  { codigo: "d_minutos", tipo: "diaria", nome: "Estudar 30 minutos", meta: 30, xp: 30, moedas: 6, valor: (p) => p.minutosHoje },
  { codigo: "s_questoes", tipo: "semanal", nome: "Resolver 100 questões", meta: 100, xp: 150, moedas: 40, valor: (p) => p.questoesSemana },
  { codigo: "s_dias", tipo: "semanal", nome: "Estudar 5 dias na semana", meta: 5, xp: 120, moedas: 35, valor: (p) => p.diasEstudadosSemana },
  { codigo: "s_simulado", tipo: "semanal", nome: "Concluir 1 simulado", meta: 1, xp: 100, moedas: 30, valor: (p) => p.simuladosSemana },
  { codigo: "s_revisoes", tipo: "semanal", nome: "Fazer 30 revisões", meta: 30, xp: 100, moedas: 25, valor: (p) => p.revisoesSemana },
];

export type ItemLoja = {
  codigo: string;
  tipo: "simbolo" | "moldura" | "titulo" | "tema" | "cor";
  nome: string;
  preco: number;
  valor: string;
};

export const LOJA: ItemLoja[] = [
  { codigo: "sim_coroa", tipo: "simbolo", nome: "Símbolo: Coroa", preco: 80, valor: "coroa" },
  { codigo: "sim_lampiao", tipo: "simbolo", nome: "Símbolo: Lampião", preco: 50, valor: "lampiao" },
  { codigo: "sim_bussola", tipo: "simbolo", nome: "Símbolo: Bússola", preco: 50, valor: "bussola" },
  { codigo: "mol_dupla", tipo: "moldura", nome: "Moldura dupla", preco: 40, valor: "dupla" },
  { codigo: "mol_ouro", tipo: "moldura", nome: "Moldura de ouro", preco: 150, valor: "ouro" },
  { codigo: "cor_musgo", tipo: "cor", nome: "Tinta verde-musgo", preco: 30, valor: "#4A6741" },
  { codigo: "cor_tinta", tipo: "cor", nome: "Tinta azul-marinho", preco: 30, valor: "#1E2A3A" },
  { codigo: "cor_ouro", tipo: "cor", nome: "Tinta dourada", preco: 90, valor: "#D9A441" },
  { codigo: "tit_cartografo", tipo: "titulo", nome: "Título: O Cartógrafo", preco: 60, valor: "O Cartógrafo" },
  { codigo: "tit_incansavel", tipo: "titulo", nome: "Título: Incansável", preco: 100, valor: "Incansável" },
  { codigo: "tit_lenda", tipo: "titulo", nome: "Título: Lenda do Edital", preco: 250, valor: "Lenda do Edital" },
  { codigo: "tema_noturno", tipo: "tema", nome: "Tema: Vigília noturna", preco: 120, valor: "noturno" },
];

/** Itens que todo mundo já tem. */
export const ITENS_GRATIS = { simbolos: ["pena", "livro", "chave"], molduras: ["simples"], cores: ["#C96F3B", "#8A5A2B", "#B3402E"] };
