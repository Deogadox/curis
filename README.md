# Curis · a jornada do concurseiro

Plataforma web gamificada para estudar para concursos públicos. O concurseiro envia o edital e o material de estudo, e a Curis monta o mapa da jornada, o plano semanal, as questões no estilo da banca, os flashcards, os resumos e os simulados.

- **Next.js 16** (App Router, Turbopack) + **TypeScript** + **Tailwind CSS 4**
- **Supabase**: autenticação (e-mail e Google), Postgres com RLS e Storage dos PDFs
- **IA**: API da Anthropic, modelo `claude-opus-5-5` (saída estruturada validada com Zod e fallback automático de modelo em caso de recusa)
- Mapa da jornada em **SVG próprio**, responsivo, sem imagens externas
- PWA (manifest + service worker simples)

## Testar sem configurar nada (modo demonstração)

```bash
npm install
npm run dev                   # abra http://localhost:3000
```

Sem as chaves do Supabase (ou com os valores de exemplo do `.env.example`), a Curis entra em **modo demonstração**: não pede conta, usa um usuário único e guarda tudo num banco local em arquivo, na pasta `.curis-demo/` (fora do Git). Dá para passar pelo onboarding, criar o **Concurso de exemplo**, resolver questões, ganhar XP, ver o mapa, fazer simulados e enviar materiais. Os dados continuam lá quando você reinicia o servidor; para recomeçar do zero, apague a pasta `.curis-demo`. Ler editais e gerar questões, flashcards e resumos continua pedindo a `ANTHROPIC_API_KEY`.

## Rodar localmente

Pré-requisitos: Node 20+ (testado no 22) e uma conta no Supabase (ou o Supabase CLI com Docker).

```bash
npm install
cp .env.example .env.local   # preencha as chaves (veja abaixo)
npm run dev                   # http://localhost:3000
```

### 1. Supabase

**Opção A, nuvem (recomendado):**
1. Crie um projeto em [supabase.com](https://supabase.com).
2. Em *SQL Editor*, cole e rode `supabase/migrations/0001_schema.sql`. Ele cria as tabelas, as políticas de segurança (RLS), o bucket `materiais` e as funções da liga semanal.
3. Em *Project Settings > API*, copie a **Project URL** e a chave **anon/publishable** para `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Em *Authentication > URL Configuration*, coloque `http://localhost:3000` em *Site URL* e adicione `http://localhost:3000/auth/callback` em *Redirect URLs* (e as mesmas com o domínio de produção).

**Opção B, local com Docker:** `npx supabase start` (já aplica a migração). Use a `API_URL` e a `ANON_KEY` que o comando mostra.

### 2. Login com Google

No Supabase: *Authentication > Providers > Google*, ative e informe o Client ID e o Client Secret criados no [Google Cloud Console](https://console.cloud.google.com/apis/credentials) (tipo "Aplicativo da Web"). No Google, a URI de redirecionamento autorizada é `https://SEU-PROJETO.supabase.co/auth/v1/callback`. Login com e-mail e senha funciona sem isso.

### 3. IA (Anthropic)

Crie uma chave em [console.anthropic.com](https://console.anthropic.com) e coloque em `ANTHROPIC_API_KEY`. Sem a chave, o app funciona com o concurso de exemplo, mas não extrai editais nem gera questões, flashcards e resumos. Para trocar o modelo, use `ANTHROPIC_MODEL`.

A página `/configurar` mostra o que ainda falta configurar.

## Testar o fluxo completo

1. Crie a conta e passe pelo onboarding (concurso alvo, cargo, banca, data, horas por dia, nível, avatar e nickname).
2. Em **Meus concursos**, escolha **Concurso de exemplo**: cria um edital fictício (Prefeitura de Vila Serena, FGV) com 4 disciplinas, 19 tópicos, uma apostila de Português, 10 questões comentadas e 8 flashcards. Funciona mesmo sem IA.
3. Para testar a IA de ponta a ponta, use os PDFs de `exemplos/`:
   - `edital-ficticio.pdf` em **Meus concursos > PDF do edital** (extrai órgão, cargo, banca, data, salário, vagas, disciplinas, tópicos e pesos; tudo editável depois);
   - `apostila-portugues.pdf` na página do concurso, em **Material de estudo**, associada a Língua Portuguesa, e depois **Gerar questões** (10 questões, com gabarito, explicação e página da fonte).
4. Resolva questões, veja XP, streak e o token andando no **Mapa**; monte um **Simulado** cronometrado; volte no dia seguinte para a **Revisão**.

Os PDFs de exemplo podem ser regerados com `npm run exemplos`.

## Como funciona

| Área | Onde |
| --- | --- |
| Esquema do banco | `supabase/migrations/0001_schema.sql` |
| Prompts e chamadas à IA | `lib/ia.ts` (só usa o material enviado; cada questão cita material, página e trecho) |
| Extração de texto (PDF, DOCX, PPTX, links) | `lib/extracao.ts` |
| Revisão espaçada (SM-2 com escada 1, 3, 7, 15 e 30 dias) | `lib/revisao.ts` |
| Plano semanal (peso no edital × desempenho; reajusta a cada 15 questões ou 2 dias) | `lib/plano.ts`, `lib/plano-server.ts` |
| XP, níveis, streak, conquistas, missões e loja | `lib/gamificacao.ts`, `lib/gamificacao-server.ts` |
| Mapa da jornada | `components/mapa/mapa-jornada.tsx` |
| Telas de jornada (mapa) | `app/(jornada)/…` |
| Telas de estudo (caderno limpo, modo foco) | `app/(caderno)/…` |

Regras principais: questão certa vale 10 XP (+1 moeda), errada 2 XP, revisão 5 XP, flashcard 3 XP, primeiro estudo do dia 20 XP (+5 moedas), simulado 50 XP + 2 por acerto. Um tópico é concluído automaticamente com 5 ou mais questões e 70% de acerto (ou marcado à mão na checklist do edital), e o token avança para o próximo tópico em aberto.

### Sobre as bibliotecas

- Os componentes de interface seguem o padrão do shadcn/ui (Radix Slot + `class-variance-authority` + `tailwind-merge`), mas foram escritos à mão no estilo pergaminho/caderno em vez de usar os componentes prontos, que trazem o visual de SaaS que o projeto quer evitar.
- Os gráficos são SVG próprios em vez de uma biblioteca de gráficos, para manter o traço desenhado à mão e o bundle leve.
- A extração de PDF usa `unpdf` (roda em ambiente serverless). PDFs escaneados vão direto para a IA ler.

## Deploy

Funciona na Vercel ou em qualquer host Node. Configure as mesmas variáveis de ambiente e ajuste `NEXT_PUBLIC_SITE_URL` e as URLs de redirecionamento no Supabase. As rotas com IA usam `maxDuration = 300`; no plano gratuito da Vercel o limite é menor, então editais muito grandes podem precisar de um plano pago.
