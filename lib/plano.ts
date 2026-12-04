import { addDias, diffDias, hojeBR, inicioSemana } from "./datas";
import type { ConcursoCompleto, StatTopico } from "./dados";

export type ItemPlano = {
  dia: string;
  topico_id: string | null;
  disciplina: string;
  topico: string;
  minutos: number;
  tipo: "teoria" | "questoes" | "revisao" | "simulado";
  motivo: string;
};

export type Prioridade = {
  topico_id: string;
  disciplina_id: string;
  disciplina: string;
  topico: string;
  score: number;
  acerto: number | null;
  tentativas: number;
  concluido: boolean;
  motivo: string;
};

/**
 * Prioridade = peso do tópico no edital × fraqueza do usuário.
 * - peso: (peso da disciplina × nº de questões) dividido pelos tópicos da disciplina
 * - fraqueza: sem questões feitas = 1,2; com questões = (1 − acerto) + 0,3; concluído = 0,25
 */
export function prioridades(concurso: ConcursoCompleto, stats: Map<string, StatTopico>): Prioridade[] {
  const pontosDisc = concurso.disciplinas.map((d) => Number(d.peso || 1) * (d.num_questoes || 5));
  const maxPontos = Math.max(1, ...pontosDisc);
  const lista: Prioridade[] = [];
  concurso.disciplinas.forEach((d, i) => {
    const pesoTopico = pontosDisc[i] / maxPontos / Math.sqrt(Math.max(1, d.topicos.length));
    for (const t of d.topicos) {
      const s = stats.get(t.id);
      const acerto = s && s.tentativas ? s.acertos / s.tentativas : null;
      let fraqueza: number;
      let motivo: string;
      if (t.concluido && (acerto === null || acerto >= 0.7)) {
        fraqueza = 0.25;
        motivo = "manutenção";
      } else if (acerto === null) {
        fraqueza = 1.2;
        motivo = "ainda não estudado";
      } else {
        fraqueza = 1 - acerto + 0.3;
        motivo = acerto < 0.5 ? `acerto baixo (${Math.round(acerto * 100)}%)` : `acerto de ${Math.round(acerto * 100)}%`;
      }
      if (pontosDisc[i] / maxPontos >= 0.75) motivo += " · alto peso no edital";
      lista.push({
        topico_id: t.id,
        disciplina_id: d.id,
        disciplina: d.nome,
        topico: t.nome,
        score: pesoTopico * fraqueza,
        acerto,
        tentativas: s?.tentativas ?? 0,
        concluido: t.concluido,
        motivo,
      });
    }
  });
  return lista.sort((a, b) => b.score - a.score);
}

export function gerarPlanoSemanal(p: {
  concurso: ConcursoCompleto;
  stats: Map<string, StatTopico>;
  horasDia: number;
  dataProva: string | null;
  revisoesPendentes: number;
  hoje?: string;
}): { semana: string; itens: ItemPlano[] } {
  const hoje = p.hoje ?? hojeBR();
  const semana = inicioSemana(hoje);
  const minutosDia = Math.round(Math.max(0.5, p.horasDia) * 60);
  const diasProva = p.dataProva ? diffDias(p.dataProva, hoje) : null;
  const scores = new Map(prioridades(p.concurso, p.stats).map((x) => [x.topico_id, { ...x }]));
  const itens: ItemPlano[] = [];
  const BLOCO = 50;

  for (let i = 0; i < 7; i++) {
    const dia = addDias(semana, i);
    if (dia < hoje) continue;
    if (p.dataProva && dia > p.dataProva) break;
    let restante = minutosDia;

    // revisão espaçada todo dia (15–25% do tempo)
    const minRev = Math.min(restante, Math.max(15, Math.round(minutosDia * (p.revisoesPendentes > 0 ? 0.25 : 0.15))));
    itens.push({ dia, topico_id: null, disciplina: "Revisão", topico: "Questões erradas e flashcards do dia", minutos: minRev, tipo: "revisao", motivo: "revisão espaçada 1-3-7-15-30" });
    restante -= minRev;

    // sábado: simulado (toda semana se faltar menos de 60 dias; senão, semana sim, semana não)
    const sabado = i === 5;
    if (sabado && restante >= 40 && (diasProva === null || diasProva < 60 || Number(semana.slice(8, 10)) % 2 === 0)) {
      const m = Math.min(restante, Math.max(60, Math.round(minutosDia * 0.6)));
      itens.push({ dia, topico_id: null, disciplina: "Simulado", topico: "Simulado na proporção do edital", minutos: m, tipo: "simulado", motivo: "treino de prova e de tempo" });
      restante -= m;
    }

    while (restante >= 20 && scores.size) {
      const melhor = [...scores.values()].sort((a, b) => b.score - a.score)[0];
      const m = Math.min(restante, BLOCO);
      const tipo = melhor.tentativas < 5 && !melhor.concluido ? "teoria" : "questoes";
      itens.push({ dia, topico_id: melhor.topico_id, disciplina: melhor.disciplina, topico: melhor.topico, minutos: m, tipo, motivo: melhor.motivo });
      melhor.score *= 0.55; // diversifica: o mesmo tópico perde prioridade depois de agendado
      if (tipo === "teoria") melhor.tentativas += 5; // próximo bloco do tópico vira questões
      restante -= m;
    }
  }
  return { semana, itens };
}
