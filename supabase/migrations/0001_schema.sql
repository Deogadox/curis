-- =========================================================
-- Curis: esquema do banco (Supabase / Postgres)
-- Rode no SQL Editor do Supabase ou com `supabase db push`.
-- =========================================================

create extension if not exists "pgcrypto";

-- ---------- PERFIL ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text unique,
  avatar jsonb not null default '{"forma":"escudo","cor":"#C96F3B","simbolo":"pena","moldura":"simples"}',
  concurso_alvo text,
  cargo text,
  banca text,
  data_prova date,
  horas_dia numeric(4,1) not null default 2,
  nivel_atual text not null default 'iniciante', -- iniciante | intermediario | avancado
  xp integer not null default 0,
  moedas integer not null default 0,
  streak_atual integer not null default 0,
  streak_max integer not null default 0,
  ultimo_dia_estudo date,
  titulo text,
  tema text not null default 'pergaminho',
  modo_foco boolean not null default false,
  onboarded boolean not null default false,
  created_at timestamptz not null default now()
);

-- cria o perfil automaticamente ao cadastrar
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- CONCURSOS / EDITAL ----------
create table if not exists public.concursos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,
  orgao text,
  cargo text,
  banca text,
  data_prova date,
  salario text,
  vagas text,
  edital_texto text,
  edital_path text,
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.disciplinas (
  id uuid primary key default gen_random_uuid(),
  concurso_id uuid not null references public.concursos(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,
  peso numeric(5,2) not null default 1,
  num_questoes integer,
  ordem integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.topicos (
  id uuid primary key default gen_random_uuid(),
  disciplina_id uuid not null references public.disciplinas(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,
  ordem integer not null default 0,
  concluido boolean not null default false,
  concluido_em timestamptz,
  created_at timestamptz not null default now()
);

-- ---------- MATERIAIS ----------
create table if not exists public.materiais (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  concurso_id uuid references public.concursos(id) on delete cascade,
  disciplina_id uuid references public.disciplinas(id) on delete set null,
  topico_id uuid references public.topicos(id) on delete set null,
  titulo text not null,
  tipo text not null, -- pdf | docx | pptx | texto | link | youtube
  url text,
  storage_path text,
  paginas jsonb not null default '[]', -- [{ "pagina": 1, "texto": "..." }]
  total_caracteres integer not null default 0,
  status text not null default 'pronto', -- processando | pronto | erro
  erro text,
  created_at timestamptz not null default now()
);

-- ---------- QUESTÕES ----------
create table if not exists public.questoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  concurso_id uuid references public.concursos(id) on delete cascade,
  disciplina_id uuid references public.disciplinas(id) on delete set null,
  topico_id uuid references public.topicos(id) on delete set null,
  material_id uuid references public.materiais(id) on delete set null,
  banca text not null default 'MULTIPLA', -- CEBRASPE | FGV | FCC | CESGRANRIO | VUNESP | MULTIPLA
  dificuldade text not null default 'medio', -- facil | medio | dificil
  enunciado text not null,
  alternativas jsonb not null default '[]', -- [{ "letra": "A", "texto": "..." }] ; CEBRASPE: C/E
  gabarito text not null,
  explicacao text not null,
  explicacoes_alternativas jsonb not null default '{}', -- { "A": "por que está errada..." }
  fonte_trecho text,
  fonte_pagina integer,
  favorita boolean not null default false,
  denunciada boolean not null default false,
  denuncia_motivo text,
  editada boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.tentativas_questoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  questao_id uuid not null references public.questoes(id) on delete cascade,
  topico_id uuid references public.topicos(id) on delete set null,
  disciplina_id uuid references public.disciplinas(id) on delete set null,
  simulado_id uuid,
  resposta text not null,
  correta boolean not null,
  tempo_seg integer not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- FLASHCARDS E RESUMOS ----------
create table if not exists public.flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  disciplina_id uuid references public.disciplinas(id) on delete set null,
  topico_id uuid references public.topicos(id) on delete set null,
  material_id uuid references public.materiais(id) on delete set null,
  frente text not null,
  verso text not null,
  fonte_pagina integer,
  created_at timestamptz not null default now()
);

create table if not exists public.resumos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topico_id uuid not null references public.topicos(id) on delete cascade,
  conteudo text not null, -- markdown simples; ==texto== vira marca-texto
  fontes jsonb not null default '[]',
  created_at timestamptz not null default now()
);

-- ---------- REVISÃO ESPAÇADA (SM-2 com escada 1-3-7-15-30) ----------
create table if not exists public.revisoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_tipo text not null, -- questao | flashcard
  item_id uuid not null,
  topico_id uuid references public.topicos(id) on delete set null,
  etapa integer not null default 0, -- índice na escada [1,3,7,15,30]
  facilidade numeric(4,2) not null default 2.5,
  proxima_em date not null,
  ultima_em timestamptz,
  ativa boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id, item_tipo, item_id)
);

-- ---------- SIMULADOS ----------
create table if not exists public.simulados (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  concurso_id uuid references public.concursos(id) on delete cascade,
  titulo text not null,
  questao_ids uuid[] not null default '{}',
  duracao_min integer not null default 60,
  status text not null default 'em_andamento', -- em_andamento | pausado | finalizado
  respostas jsonb not null default '{}', -- { questao_id: "A" }
  tempo_gasto_seg integer not null default 0,
  acertos integer,
  total integer,
  resultado jsonb,
  iniciado_em timestamptz not null default now(),
  finalizado_em timestamptz,
  created_at timestamptz not null default now()
);

-- ---------- PLANO DE ESTUDOS ----------
create table if not exists public.planos_estudo (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  concurso_id uuid not null references public.concursos(id) on delete cascade,
  semana_inicio date not null,
  itens jsonb not null default '[]',
  gerado_em timestamptz not null default now(),
  unique (user_id, concurso_id, semana_inicio)
);

-- ---------- TEMPO DE ESTUDO ----------
create table if not exists public.sessoes_estudo (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topico_id uuid references public.topicos(id) on delete set null,
  atividade text not null default 'estudo',
  segundos integer not null,
  dia date not null default (now() at time zone 'America/Sao_Paulo')::date,
  created_at timestamptz not null default now()
);

-- ---------- GAMIFICAÇÃO ----------
create table if not exists public.xp_eventos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null, -- questao_certa | questao_errada | revisao | dia_estudado | simulado | missao | conquista | compra
  xp integer not null default 0,
  moedas integer not null default 0,
  referencia text,
  dia date not null default (now() at time zone 'America/Sao_Paulo')::date,
  created_at timestamptz not null default now()
);

create table if not exists public.conquistas (
  user_id uuid not null references auth.users(id) on delete cascade,
  codigo text not null,
  desbloqueada_em timestamptz not null default now(),
  primary key (user_id, codigo)
);

create table if not exists public.missoes (
  user_id uuid not null references auth.users(id) on delete cascade,
  codigo text not null,
  periodo text not null, -- '2026-12-03' (diária) ou '2026-W49' (semanal)
  resgatada_em timestamptz not null default now(),
  primary key (user_id, codigo, periodo)
);

create table if not exists public.inventario (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_codigo text not null,
  comprado_em timestamptz not null default now(),
  primary key (user_id, item_codigo)
);

create table if not exists public.amizades (
  user_id uuid not null references auth.users(id) on delete cascade,
  amigo_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, amigo_id)
);

-- Liga semanal: XP da semana de todos (só nickname/avatar são expostos)
create or replace function public.ranking_semanal(inicio date, apenas_amigos boolean default false)
returns table (user_id uuid, nickname text, avatar jsonb, titulo text, xp_semana bigint, nivel_xp integer)
language sql security definer set search_path = public stable as $$
  select p.id, p.nickname, p.avatar, p.titulo, coalesce(sum(e.xp), 0)::bigint as xp_semana, p.xp
  from profiles p
  left join xp_eventos e on e.user_id = p.id and e.dia >= inicio and e.dia < inicio + 7 and e.xp > 0
  where p.onboarded
    and (not apenas_amigos or p.id = auth.uid()
         or p.id in (select amigo_id from amizades where amizades.user_id = auth.uid()))
  group by p.id
  order by xp_semana desc, p.xp desc
  limit 50;
$$;

create or replace function public.buscar_perfil_por_nickname(nick text)
returns table (id uuid, nickname text)
language sql security definer set search_path = public stable as $$
  select id, nickname from profiles where lower(nickname) = lower(nick) limit 1;
$$;

-- ---------- ÍNDICES ----------
create index if not exists idx_disciplinas_concurso on public.disciplinas(concurso_id);
create index if not exists idx_topicos_disciplina on public.topicos(disciplina_id);
create index if not exists idx_questoes_topico on public.questoes(user_id, topico_id);
create index if not exists idx_tentativas_user on public.tentativas_questoes(user_id, created_at);
create index if not exists idx_revisoes_due on public.revisoes(user_id, proxima_em) where ativa;
create index if not exists idx_xp_user_dia on public.xp_eventos(user_id, dia);
create index if not exists idx_materiais_concurso on public.materiais(concurso_id);

-- ---------- RLS: cada usuário vê só o que é dele ----------
do $$
declare t text;
begin
  foreach t in array array['concursos','disciplinas','topicos','materiais','questoes','tentativas_questoes',
    'flashcards','resumos','revisoes','simulados','planos_estudo','sessoes_estudo','xp_eventos',
    'conquistas','missoes','inventario','amizades']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "dono" on public.%I', t);
    execute format('create policy "dono" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;

alter table public.profiles enable row level security;
drop policy if exists "perfil proprio" on public.profiles;
create policy "perfil proprio" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);

-- ---------- STORAGE ----------
insert into storage.buckets (id, name, public) values ('materiais', 'materiais', false)
  on conflict (id) do nothing;

drop policy if exists "materiais dono le" on storage.objects;
create policy "materiais dono le" on storage.objects for select
  using (bucket_id = 'materiais' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "materiais dono escreve" on storage.objects;
create policy "materiais dono escreve" on storage.objects for insert
  with check (bucket_id = 'materiais' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "materiais dono apaga" on storage.objects;
create policy "materiais dono apaga" on storage.objects for delete
  using (bucket_id = 'materiais' and (storage.foldername(name))[1] = auth.uid()::text);
