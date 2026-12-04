export type Banca = "CEBRASPE" | "FGV" | "FCC" | "CESGRANRIO" | "VUNESP" | "MULTIPLA";
export type Dificuldade = "facil" | "medio" | "dificil";

export const BANCAS: { valor: Banca; nome: string; descricao: string }[] = [
  { valor: "CEBRASPE", nome: "CEBRASPE (Cespe)", descricao: "Certo ou Errado" },
  { valor: "FGV", nome: "FGV", descricao: "A–E, enunciados longos e interpretativos" },
  { valor: "FCC", nome: "FCC", descricao: "A–E, foco na letra da lei e no texto" },
  { valor: "CESGRANRIO", nome: "CESGRANRIO", descricao: "A–E, objetiva e contextualizada" },
  { valor: "VUNESP", nome: "VUNESP", descricao: "A–E, direta, cobra detalhes" },
  { valor: "MULTIPLA", nome: "Múltipla escolha", descricao: "A–E tradicional" },
];

export const DIFICULDADES: { valor: Dificuldade; nome: string }[] = [
  { valor: "facil", nome: "Fácil" },
  { valor: "medio", nome: "Médio" },
  { valor: "dificil", nome: "Difícil" },
];

export type Avatar = {
  forma: "escudo" | "circulo" | "losango" | "estrela";
  cor: string;
  simbolo: "pena" | "livro" | "chave" | "coroa" | "lampiao" | "bussola";
  moldura: "simples" | "dupla" | "ouro";
};

export type Profile = {
  id: string;
  nickname: string | null;
  avatar: Avatar;
  concurso_alvo: string | null;
  cargo: string | null;
  banca: string | null;
  data_prova: string | null;
  horas_dia: number;
  nivel_atual: string;
  xp: number;
  moedas: number;
  streak_atual: number;
  streak_max: number;
  ultimo_dia_estudo: string | null;
  titulo: string | null;
  tema: string;
  modo_foco: boolean;
  onboarded: boolean;
};

export type Concurso = {
  id: string;
  user_id: string;
  nome: string;
  orgao: string | null;
  cargo: string | null;
  banca: string | null;
  data_prova: string | null;
  salario: string | null;
  vagas: string | null;
  edital_texto: string | null;
  ativo: boolean;
  created_at: string;
};

export type Disciplina = {
  id: string;
  concurso_id: string;
  nome: string;
  peso: number;
  num_questoes: number | null;
  ordem: number;
};

export type Topico = {
  id: string;
  disciplina_id: string;
  nome: string;
  ordem: number;
  concluido: boolean;
};

export type PaginaMaterial = { pagina: number; texto: string };

export type Material = {
  id: string;
  concurso_id: string | null;
  disciplina_id: string | null;
  topico_id: string | null;
  titulo: string;
  tipo: string;
  url: string | null;
  storage_path: string | null;
  paginas: PaginaMaterial[];
  total_caracteres: number;
  status: string;
  erro: string | null;
  created_at: string;
};

export type Alternativa = { letra: string; texto: string };

export type Questao = {
  id: string;
  concurso_id: string | null;
  disciplina_id: string | null;
  topico_id: string | null;
  material_id: string | null;
  banca: Banca;
  dificuldade: Dificuldade;
  enunciado: string;
  alternativas: Alternativa[];
  gabarito: string;
  explicacao: string;
  explicacoes_alternativas: Record<string, string>;
  fonte_trecho: string | null;
  fonte_pagina: number | null;
  favorita: boolean;
  denunciada: boolean;
  denuncia_motivo: string | null;
  editada: boolean;
  created_at: string;
};

export type Flashcard = {
  id: string;
  disciplina_id: string | null;
  topico_id: string | null;
  material_id: string | null;
  frente: string;
  verso: string;
  fonte_pagina: number | null;
};

export type Simulado = {
  id: string;
  concurso_id: string | null;
  titulo: string;
  questao_ids: string[];
  duracao_min: number;
  status: "em_andamento" | "pausado" | "finalizado";
  respostas: Record<string, string>;
  tempo_gasto_seg: number;
  acertos: number | null;
  total: number | null;
  resultado: ResultadoSimulado | null;
  iniciado_em: string;
  finalizado_em: string | null;
};

export type ResultadoSimulado = {
  porDisciplina: { disciplina_id: string | null; nome: string; acertos: number; total: number }[];
  fortes: string[];
  fracos: string[];
  xpGanho: number;
  topicosAvancados: number;
};
