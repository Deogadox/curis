// Dados de exemplo: um edital FICTÍCIO e uma apostila curta, para testar o fluxo completo.
// Também usados para gerar os PDFs da pasta /exemplos (npm run exemplos).

export const EDITAL_EXEMPLO = `PREFEITURA MUNICIPAL DE VILA SERENA – ESTADO FICTÍCIO
EDITAL DE CONCURSO PÚBLICO Nº 01/2027
(Documento fictício, criado apenas para testes da plataforma Curis)

O Prefeito Municipal de Vila Serena torna pública a realização de concurso público para provimento de cargos efetivos do quadro de pessoal da Prefeitura, que será regido por este edital e executado pela Fundação Getulio Vargas (FGV).

1. DO CARGO
1.1 Cargo: Assistente Administrativo
1.2 Escolaridade: nível médio completo
1.3 Vagas: 40 (quarenta) vagas, sendo 2 reservadas a pessoas com deficiência e 8 a candidatos negros
1.4 Remuneração inicial: R$ 3.250,00 (três mil, duzentos e cinquenta reais)
1.5 Jornada: 40 horas semanais

2. DAS INSCRIÇÕES
2.1 As inscrições serão realizadas de 10/02/2027 a 10/03/2027, exclusivamente pela internet.
2.2 Taxa de inscrição: R$ 75,00.

3. DA PROVA OBJETIVA
3.1 A prova objetiva será aplicada em 18 de abril de 2027, no turno da manhã, com duração de 4 horas.
3.2 A prova terá 40 questões de múltipla escolha, com 5 alternativas (A a E), distribuídas conforme o quadro abaixo:

QUADRO DE PROVAS
Disciplina | Nº de questões | Peso
Língua Portuguesa | 15 | 2
Noções de Direito Administrativo | 10 | 2
Raciocínio Lógico-Matemático | 10 | 1
Noções de Informática | 5 | 1

3.3 Será considerado aprovado o candidato que obtiver, no mínimo, 50% dos pontos da prova.

ANEXO I – CONTEÚDO PROGRAMÁTICO

LÍNGUA PORTUGUESA: 1. Compreensão e interpretação de textos. 2. Ortografia oficial e acentuação gráfica. 3. Classes de palavras. 4. Concordância verbal e nominal. 5. Regência verbal e nominal; emprego do sinal indicativo de crase. 6. Pontuação.

NOÇÕES DE DIREITO ADMINISTRATIVO: 1. Princípios da Administração Pública (art. 37 da Constituição Federal). 2. Atos administrativos: conceito, atributos e elementos. 3. Poderes administrativos. 4. Agentes públicos. 5. Licitações e contratos (Lei nº 14.133/2021): noções gerais.

RACIOCÍNIO LÓGICO-MATEMÁTICO: 1. Proposições e conectivos lógicos. 2. Tabela-verdade. 3. Equivalências lógicas e negação de proposições. 4. Porcentagem. 5. Princípios de contagem.

NOÇÕES DE INFORMÁTICA: 1. Sistema operacional Windows: arquivos e pastas. 2. Editores de texto e planilhas eletrônicas. 3. Internet, correio eletrônico e noções de segurança da informação.

Vila Serena, 2 de janeiro de 2027.
Prefeito Municipal (fictício)`;

export const APOSTILA_TITULO = "Apostila de Língua Portuguesa – Concordância, Crase e Pontuação";

export const APOSTILA_PAGINAS: string[] = [
  `APOSTILA DE LÍNGUA PORTUGUESA – CONCORDÂNCIA, CRASE E PONTUAÇÃO
(Material de exemplo da plataforma Curis)

CAPÍTULO 1 – CONCORDÂNCIA VERBAL

Regra geral: o verbo concorda com o sujeito em número e pessoa. Exemplo: "Os candidatos chegaram cedo."

Sujeito composto anteposto ao verbo: o verbo vai para o plural. Exemplo: "O edital e o cronograma foram publicados."

Sujeito composto posposto ao verbo: o verbo pode ir para o plural ou concordar com o núcleo mais próximo. Exemplo: "Chegaram o diretor e os assessores" ou "Chegou o diretor e os assessores."

Verbo HAVER no sentido de existir ou de tempo decorrido é impessoal: fica sempre na 3ª pessoa do singular. Exemplos: "Houve muitas inscrições." "Há anos que estudo para concursos." O erro comum é escrever "Houveram muitas inscrições".

O verbo FAZER indicando tempo decorrido ou fenômeno da natureza também é impessoal: "Faz dois anos que o concurso não abre."

Na locução verbal com verbo impessoal, o auxiliar também fica no singular: "Deve haver novas vagas" (e não "Devem haver").

Voz passiva sintética (com o pronome SE): o verbo concorda com o sujeito paciente. Exemplo: "Vendem-se casas." "Aluga-se sala." Já com verbo transitivo indireto, o SE é índice de indeterminação do sujeito e o verbo fica no singular: "Precisa-se de assistentes."`,

  `CAPÍTULO 2 – CONCORDÂNCIA NOMINAL

Regra geral: o artigo, o adjetivo, o numeral e o pronome concordam em gênero e número com o substantivo a que se referem.

Adjetivo posposto a dois ou mais substantivos: pode concordar com o mais próximo ou ir para o plural. Exemplo: "Comprou caderno e caneta nova" ou "Comprou caderno e caneta novos."

Adjetivo anteposto a dois ou mais substantivos: concorda, em regra, com o mais próximo. Exemplo: "Escolheu ótima data e horário."

As palavras ANEXO, INCLUSO, OBRIGADO e MESMO concordam com o nome a que se referem. Exemplos: "Seguem anexas as certidões." "Ela disse: muito obrigada."

A palavra MEIO, quando advérbio (= um pouco), é invariável: "A candidata estava meio nervosa." Quando numeral (= metade), concorda: "Comeu meia pizza."

A palavra BASTANTE é variável quando adjetivo (= suficiente, muitos): "Há bastantes vagas." É invariável quando advérbio: "Eles estudaram bastante."

As expressões É PROIBIDO, É NECESSÁRIO e É BOM ficam invariáveis quando o sujeito não vem determinado por artigo: "É proibido entrada." Com artigo, há concordância: "É proibida a entrada."`,

  `CAPÍTULO 3 – EMPREGO DO SINAL INDICATIVO DE CRASE

Crase é a fusão da preposição A com o artigo feminino A (ou com o A inicial dos pronomes aquele, aquela, aquilo). É marcada pelo acento grave (à).

Regra prática: troque a palavra feminina por uma masculina. Se aparecer "ao", há crase. Exemplo: "Fui à prefeitura" (Fui ao cartório).

Não ocorre crase:
- antes de palavras masculinas: "Andou a cavalo";
- antes de verbos: "Começou a estudar";
- antes de pronomes pessoais e da maioria dos pronomes de tratamento: "Entreguei a ela", "Requeiro a Vossa Senhoria";
- entre palavras repetidas: "cara a cara", "gota a gota";
- quando o A estiver no singular e a palavra seguinte no plural: "Refiro-me a pessoas honestas".

Crase obrigatória:
- nas locuções adverbiais, prepositivas e conjuntivas femininas: "às vezes", "à noite", "à medida que", "à custa de";
- na indicação de horas: "A prova começa às 8 horas";
- na expressão "à moda de", mesmo subentendida: "bife à milanesa".

Crase facultativa:
- antes de pronomes possessivos femininos no singular: "Fiz referência à (a) sua proposta";
- antes de nomes próprios femininos de pessoas: "Entreguei o documento à (a) Maria";
- depois da preposição ATÉ: "Foi até à (a) praça".`,

  `CAPÍTULO 4 – PONTUAÇÃO: O USO DA VÍRGULA

Não se separa por vírgula o sujeito do predicado, nem o verbo de seus complementos. Exemplo de erro: "Os candidatos aprovados, serão convocados."

Usa-se vírgula:
- para separar o aposto explicativo: "Vila Serena, cidade do interior, abriu concurso";
- para separar o vocativo: "Candidatos, atenção ao horário";
- para isolar adjunto adverbial deslocado, sobretudo quando longo: "Na manhã do dia da prova, os portões serão fechados." Quando o adjunto é curto, a vírgula é facultativa;
- para separar orações coordenadas assindéticas: "Estudou, revisou, passou";
- antes das conjunções adversativas (mas, porém, contudo, todavia): "Estudou muito, mas não fez simulados";
- para isolar orações adjetivas explicativas: "Os servidores, que foram treinados, atenderam bem" (todos foram treinados).

A oração adjetiva restritiva NÃO leva vírgula: "Os servidores que foram treinados atenderam bem" (apenas os treinados atenderam bem). A presença ou ausência da vírgula muda o sentido da frase, e as bancas cobram muito essa diferença.

Ponto e vírgula: separa itens de enumerações longas e orações coordenadas que já contêm vírgulas.

Dois-pontos: introduzem enumeração, citação ou esclarecimento: "Leve o seguinte: documento com foto e caneta preta."`,
];

type QuestaoExemplo = {
  topico: string;
  dificuldade: "facil" | "medio" | "dificil";
  enunciado: string;
  alternativas: [string, string, string, string, string];
  gabarito: "A" | "B" | "C" | "D" | "E";
  explicacao: string;
  porAlternativa: [string, string, string, string, string];
  pagina: number;
  trecho: string;
};

export const QUESTOES_EXEMPLO: QuestaoExemplo[] = [
  {
    topico: "Concordância verbal e nominal",
    dificuldade: "facil",
    enunciado: "Assinale a opção em que a concordância verbal está de acordo com a norma-padrão.",
    alternativas: [
      "Houveram muitas inscrições no último concurso.",
      "Devem haver novas vagas no próximo edital.",
      "Houve muitas inscrições no último concurso.",
      "Fazem dois anos que o concurso não abre.",
      "Precisam-se de assistentes administrativos.",
    ],
    gabarito: "C",
    explicacao: "O verbo HAVER no sentido de existir é impessoal e fica na 3ª pessoa do singular: \"Houve muitas inscrições\".",
    porAlternativa: [
      "Errada: HAVER (existir) é impessoal; o correto é \"Houve\".",
      "Errada: na locução com verbo impessoal, o auxiliar fica no singular: \"Deve haver\".",
      "Correta: HAVER impessoal no singular.",
      "Errada: FAZER indicando tempo decorrido é impessoal: \"Faz dois anos\".",
      "Errada: com verbo transitivo indireto, o SE indetermina o sujeito e o verbo fica no singular: \"Precisa-se de\".",
    ],
    pagina: 1,
    trecho: "Verbo HAVER no sentido de existir ou de tempo decorrido é impessoal: fica sempre na 3ª pessoa do singular.",
  },
  {
    topico: "Concordância verbal e nominal",
    dificuldade: "medio",
    enunciado: "Considerando as regras de voz passiva sintética e de índice de indeterminação do sujeito, assinale a frase correta.",
    alternativas: [
      "Vende-se casas no centro de Vila Serena.",
      "Aluga-se salas para treinamento.",
      "Vendem-se casas no centro de Vila Serena.",
      "Precisam-se de novos servidores.",
      "Alugam-se de salas para treinamento.",
    ],
    gabarito: "C",
    explicacao: "Na voz passiva sintética, o verbo concorda com o sujeito paciente: \"casas\" está no plural, logo \"Vendem-se casas\".",
    porAlternativa: [
      "Errada: o sujeito paciente \"casas\" exige o verbo no plural.",
      "Errada: \"salas\" é sujeito paciente no plural; o correto é \"Alugam-se salas\".",
      "Correta: verbo no plural concordando com o sujeito paciente.",
      "Errada: com verbo transitivo indireto (precisar de), o verbo fica no singular.",
      "Errada: \"alugar\" é transitivo direto; não se usa a preposição \"de\".",
    ],
    pagina: 1,
    trecho: "Voz passiva sintética (com o pronome SE): o verbo concorda com o sujeito paciente. Exemplo: \"Vendem-se casas.\"",
  },
  {
    topico: "Concordância verbal e nominal",
    dificuldade: "medio",
    enunciado: "Assinale a opção em que a concordância nominal está correta.",
    alternativas: [
      "Seguem anexo as certidões solicitadas.",
      "A candidata estava meia nervosa antes da prova.",
      "Há bastante vagas para o cargo.",
      "É proibida entrada de pessoas estranhas.",
      "Seguem anexas as certidões solicitadas.",
    ],
    gabarito: "E",
    explicacao: "ANEXO concorda com o nome a que se refere: \"as certidões\" (feminino plural) → \"anexas\".",
    porAlternativa: [
      "Errada: ANEXO deve concordar com \"certidões\": \"anexas\".",
      "Errada: MEIO, como advérbio (= um pouco), é invariável: \"meio nervosa\".",
      "Errada: BASTANTE como adjetivo (= muitas) concorda: \"bastantes vagas\".",
      "Errada: sem artigo, a expressão fica invariável: \"É proibido entrada\"; com artigo: \"É proibida a entrada\".",
      "Correta: \"anexas\" concorda com \"certidões\".",
    ],
    pagina: 2,
    trecho: "As palavras ANEXO, INCLUSO, OBRIGADO e MESMO concordam com o nome a que se referem. Exemplos: \"Seguem anexas as certidões.\"",
  },
  {
    topico: "Concordância verbal e nominal",
    dificuldade: "dificil",
    enunciado: "Em \"Eles estudaram bastante e há bastantes questões resolvidas\", as duas ocorrências de BASTANTE são, respectivamente:",
    alternativas: [
      "adjetivo e advérbio, ambas invariáveis.",
      "advérbio invariável e adjetivo variável.",
      "adjetivo variável e advérbio invariável.",
      "advérbio variável e adjetivo invariável.",
      "advérbio invariável e advérbio variável.",
    ],
    gabarito: "B",
    explicacao: "Em \"estudaram bastante\", a palavra modifica o verbo (advérbio, invariável). Em \"bastantes questões\", acompanha o substantivo (adjetivo, variável).",
    porAlternativa: [
      "Errada: a primeira é advérbio e a segunda é adjetivo variável.",
      "Correta: advérbio invariável e adjetivo variável.",
      "Errada: a ordem está invertida.",
      "Errada: advérbio é invariável e o adjetivo varia.",
      "Errada: a segunda ocorrência é adjetivo, não advérbio.",
    ],
    pagina: 2,
    trecho: "A palavra BASTANTE é variável quando adjetivo (= suficiente, muitos): \"Há bastantes vagas.\" É invariável quando advérbio: \"Eles estudaram bastante.\"",
  },
  {
    topico: "Regência verbal e nominal; emprego do sinal indicativo de crase",
    dificuldade: "facil",
    enunciado: "Assinale a frase em que o sinal indicativo de crase foi empregado corretamente.",
    alternativas: [
      "O candidato começou à estudar em janeiro.",
      "A prova começa às 8 horas.",
      "Entreguei o requerimento à ele.",
      "Ficaram frente à frente com o examinador.",
      "Refiro-me à pessoas honestas.",
    ],
    gabarito: "B",
    explicacao: "Na indicação de horas, a crase é obrigatória: \"às 8 horas\".",
    porAlternativa: [
      "Errada: não há crase antes de verbo.",
      "Correta: crase obrigatória na indicação de horas.",
      "Errada: não há crase antes de pronome pessoal.",
      "Errada: não há crase entre palavras repetidas.",
      "Errada: A no singular diante de palavra no plural indica só preposição.",
    ],
    pagina: 3,
    trecho: "na indicação de horas: \"A prova começa às 8 horas\";",
  },
  {
    topico: "Regência verbal e nominal; emprego do sinal indicativo de crase",
    dificuldade: "medio",
    enunciado: "Em qual das opções o uso do acento grave é FACULTATIVO?",
    alternativas: [
      "Saiu às pressas do local de prova.",
      "Fiz referência à sua proposta.",
      "Voltou à prefeitura depois do almoço.",
      "Saímos às 18 horas.",
      "Pediu bife à milanesa.",
    ],
    gabarito: "B",
    explicacao: "Antes de pronome possessivo feminino no singular, a crase é facultativa: \"à (a) sua proposta\".",
    porAlternativa: [
      "Errada: locução adverbial feminina, crase obrigatória.",
      "Correta: pronome possessivo feminino singular, crase facultativa.",
      "Errada: \"voltou ao cartório\" mostra que há crase obrigatória.",
      "Errada: indicação de horas, crase obrigatória.",
      "Errada: \"à moda de\", mesmo subentendida, exige crase.",
    ],
    pagina: 3,
    trecho: "antes de pronomes possessivos femininos no singular: \"Fiz referência à (a) sua proposta\";",
  },
  {
    topico: "Regência verbal e nominal; emprego do sinal indicativo de crase",
    dificuldade: "dificil",
    enunciado: "Segundo a regra prática de substituição por palavra masculina, assinale a frase que deve receber o acento grave no A destacado: ",
    alternativas: [
      "Andou A cavalo até a fazenda.",
      "Requeiro A Vossa Senhoria a revisão da nota.",
      "Fui A biblioteca municipal ontem.",
      "Tomou o remédio gota A gota.",
      "Começou A revisar o edital.",
    ],
    gabarito: "C",
    explicacao: "Trocando por masculino: \"Fui ao cartório\". Como aparece \"ao\", há crase: \"Fui à biblioteca\".",
    porAlternativa: [
      "Errada: antes de palavra masculina não há crase.",
      "Errada: não há crase antes da maioria dos pronomes de tratamento.",
      "Correta: \"Fui ao cartório\" → \"Fui à biblioteca\".",
      "Errada: não há crase entre palavras repetidas.",
      "Errada: não há crase antes de verbo.",
    ],
    pagina: 3,
    trecho: "Regra prática: troque a palavra feminina por uma masculina. Se aparecer \"ao\", há crase.",
  },
  {
    topico: "Pontuação",
    dificuldade: "facil",
    enunciado: "Assinale a frase pontuada de acordo com a norma-padrão.",
    alternativas: [
      "Os candidatos aprovados, serão convocados por edital.",
      "Candidatos atenção ao horário de fechamento dos portões.",
      "Estudou muito mas, não fez simulados.",
      "Vila Serena, cidade do interior, abriu concurso.",
      "A prefeitura publicou, o resultado final.",
    ],
    gabarito: "D",
    explicacao: "O aposto explicativo \"cidade do interior\" deve ser isolado por vírgulas.",
    porAlternativa: [
      "Errada: não se separa o sujeito do predicado por vírgula.",
      "Errada: o vocativo \"Candidatos\" deve ser isolado por vírgula.",
      "Errada: a vírgula vem antes da conjunção adversativa: \"muito, mas\".",
      "Correta: aposto explicativo entre vírgulas.",
      "Errada: não se separa o verbo de seu complemento.",
    ],
    pagina: 4,
    trecho: "para separar o aposto explicativo: \"Vila Serena, cidade do interior, abriu concurso\";",
  },
  {
    topico: "Pontuação",
    dificuldade: "dificil",
    enunciado: "Compare: (I) \"Os servidores, que foram treinados, atenderam bem.\" (II) \"Os servidores que foram treinados atenderam bem.\" É correto afirmar que:",
    alternativas: [
      "as duas frases têm exatamente o mesmo sentido.",
      "em I, apenas parte dos servidores foi treinada.",
      "em II, todos os servidores foram treinados.",
      "em I, todos os servidores foram treinados; em II, só os treinados atenderam bem.",
      "a frase II está incorreta por não ter vírgulas.",
    ],
    gabarito: "D",
    explicacao: "Em I, a oração adjetiva é explicativa (todos foram treinados). Em II, é restritiva (apenas os treinados atenderam bem). A vírgula muda o sentido.",
    porAlternativa: [
      "Errada: a vírgula altera o sentido.",
      "Errada: em I, a explicativa generaliza: todos foram treinados.",
      "Errada: em II, a restritiva delimita só os treinados.",
      "Correta: explicativa generaliza, restritiva delimita.",
      "Errada: a oração adjetiva restritiva não leva vírgula; a frase está correta.",
    ],
    pagina: 4,
    trecho: "A oração adjetiva restritiva NÃO leva vírgula: \"Os servidores que foram treinados atenderam bem\" (apenas os treinados atenderam bem).",
  },
  {
    topico: "Pontuação",
    dificuldade: "medio",
    enunciado: "Assinale a opção em que a vírgula é FACULTATIVA, segundo a apostila.",
    alternativas: [
      "Candidatos, atenção.",
      "Estudou, revisou, passou.",
      "Hoje, haverá prova.",
      "Estudou muito, mas não passou.",
      "Vila Serena, cidade do interior, abriu concurso.",
    ],
    gabarito: "C",
    explicacao: "O adjunto adverbial curto deslocado (\"Hoje\") admite vírgula facultativa.",
    porAlternativa: [
      "Errada: vocativo exige vírgula.",
      "Errada: orações coordenadas assindéticas são separadas por vírgula.",
      "Correta: adjunto adverbial curto deslocado, vírgula facultativa.",
      "Errada: antes de conjunção adversativa usa-se vírgula.",
      "Errada: aposto explicativo exige vírgulas.",
    ],
    pagina: 4,
    trecho: "Quando o adjunto é curto, a vírgula é facultativa;",
  },
];

export const FLASHCARDS_EXEMPLO: { topico: string; frente: string; verso: string; pagina: number }[] = [
  { topico: "Concordância verbal e nominal", frente: "HAVER no sentido de existir vai para o plural?", verso: "Não. É impessoal: fica na 3ª pessoa do singular (\"Houve muitas inscrições\").", pagina: 1 },
  { topico: "Concordância verbal e nominal", frente: "\"Deve haver\" ou \"Devem haver\" novas vagas?", verso: "\"Deve haver\": na locução com verbo impessoal, o auxiliar também fica no singular.", pagina: 1 },
  { topico: "Concordância verbal e nominal", frente: "Diferença entre \"Vendem-se casas\" e \"Precisa-se de assistentes\"", verso: "No 1º, voz passiva sintética (verbo concorda com o sujeito paciente). No 2º, SE indetermina o sujeito (verbo no singular).", pagina: 1 },
  { topico: "Concordância verbal e nominal", frente: "MEIO varia?", verso: "Como advérbio (= um pouco) é invariável: \"meio nervosa\". Como numeral (= metade) varia: \"meia pizza\".", pagina: 2 },
  { topico: "Regência verbal e nominal; emprego do sinal indicativo de crase", frente: "Regra prática da crase", verso: "Troque a palavra feminina por uma masculina. Se aparecer \"ao\", há crase.", pagina: 3 },
  { topico: "Regência verbal e nominal; emprego do sinal indicativo de crase", frente: "Três casos de crase facultativa", verso: "Antes de possessivo feminino singular, antes de nome próprio feminino de pessoa e depois de ATÉ.", pagina: 3 },
  { topico: "Pontuação", frente: "Oração adjetiva explicativa x restritiva: qual leva vírgula?", verso: "Só a explicativa (generaliza). A restritiva não leva vírgula (delimita).", pagina: 4 },
  { topico: "Pontuação", frente: "Pode haver vírgula entre sujeito e predicado?", verso: "Não. Também não se separa o verbo de seus complementos.", pagina: 4 },
];
