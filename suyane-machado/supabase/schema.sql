-- =====================================================================
-- Suyane Machado — Psicóloga Infantil
-- Schema completo do Supabase (Postgres + Auth + Storage)
--
-- Como usar: Supabase → SQL Editor → cole este arquivo inteiro → Run.
-- É idempotente quando viável: pode rodar de novo sem apagar dados.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null default '',
  especialidade text,
  created_at timestamptz not null default now()
);

create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome text not null,
  data_nascimento date,
  responsavel text,
  telefone_responsavel text,
  diagnostico text,
  escola text,
  observacoes text,
  foto_path text,
  consentimento_lgpd boolean not null default false,
  arquivado boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.evolutions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  data date not null default current_date,
  tipo text,
  descricao text not null,
  objetivos text,
  observacoes text,
  proximos_passos text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.anamneses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  queixa_principal text,
  historico_gestacional text,
  desenvolvimento text,
  saude text,
  rotina text,
  escola_historico text,
  observacoes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, patient_id)
);

create table if not exists public.school_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  data date not null default current_date,
  nome_at text,
  anotacoes text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  titulo text not null,
  data date not null default current_date,
  tipo text,
  status text not null default 'rascunho' check (status in ('rascunho', 'finalizado')),
  conteudo text not null default '',
  resumo_ia text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  patient_id uuid references public.patients (id) on delete cascade,
  report_id uuid references public.reports (id) on delete set null,
  titulo text,
  especialidade text,
  arquivo_path text not null,
  arquivo_nome text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  data date not null default current_date,
  hora_inicio time not null,
  hora_fim time not null,
  tipo text,
  status text not null default 'agendado' check (status in ('agendado', 'realizado', 'cancelado', 'falta')),
  observacoes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.team_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  profissional text not null,
  funcao text,
  valor numeric(10, 2) not null default 0,
  data date not null default current_date,
  status text not null default 'pendente' check (status in ('pendente', 'pago')),
  observacoes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Controle de uso do "Resumir com IA" (limite diário por usuária).
create table if not exists public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  modelo text,
  created_at timestamptz not null default now()
);

-- Índices úteis
create index if not exists patients_user_idx on public.patients (user_id);
create index if not exists evolutions_patient_idx on public.evolutions (patient_id, data desc);
create index if not exists school_logs_patient_idx on public.school_logs (patient_id, data desc);
create index if not exists reports_patient_idx on public.reports (patient_id, data desc);
create index if not exists documents_patient_idx on public.documents (patient_id);
create index if not exists appointments_user_data_idx on public.appointments (user_id, data);
create index if not exists team_payments_user_data_idx on public.team_payments (user_id, data);
create index if not exists ai_usage_user_created_idx on public.ai_usage (user_id, created_at desc);

-- updated_at automático
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['patients','evolutions','anamneses','school_logs','reports','documents','appointments','team_payments']
  loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Row Level Security: cada terapeuta só lê/altera os próprios registros
-- ---------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.patients enable row level security;
alter table public.evolutions enable row level security;
alter table public.anamneses enable row level security;
alter table public.school_logs enable row level security;
alter table public.reports enable row level security;
alter table public.documents enable row level security;
alter table public.appointments enable row level security;
alter table public.team_payments enable row level security;
alter table public.ai_usage enable row level security;

-- Perfil: a dona lê e atualiza o próprio perfil.
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

-- Tabelas de dados: políticas de dona do registro (user_id).
do $$
declare t text;
begin
  foreach t in array array['patients','evolutions','anamneses','school_logs','reports','documents','appointments','team_payments']
  loop
    execute format('drop policy if exists "%s_select_own" on public.%I', t, t);
    execute format('create policy "%s_select_own" on public.%I for select using (auth.uid() = user_id)', t, t);
    execute format('drop policy if exists "%s_insert_own" on public.%I', t, t);
    execute format('create policy "%s_insert_own" on public.%I for insert with check (auth.uid() = user_id)', t, t);
    execute format('drop policy if exists "%s_update_own" on public.%I', t, t);
    execute format('create policy "%s_update_own" on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id)', t, t);
    execute format('drop policy if exists "%s_delete_own" on public.%I', t, t);
    execute format('create policy "%s_delete_own" on public.%I for delete using (auth.uid() = user_id)', t, t);
  end loop;
end $$;

-- ai_usage: a usuária pode ver o próprio uso; a escrita é feita pela
-- função serverless com a service role (que ignora RLS).
drop policy if exists "ai_usage_select_own" on public.ai_usage;
create policy "ai_usage_select_own" on public.ai_usage
  for select using (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- Trigger: cria o profile automaticamente no cadastro
-- ---------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nome, especialidade)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nome', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'especialidade'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Storage: bucket privado "documentos", pasta por usuária
-- Caminho dos arquivos: <user_id>/<patient_id>/<arquivo>
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('documentos', 'documentos', false)
on conflict (id) do update set public = false;

drop policy if exists "documentos_select_own" on storage.objects;
create policy "documentos_select_own" on storage.objects
  for select using (
    bucket_id = 'documentos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "documentos_insert_own" on storage.objects;
create policy "documentos_insert_own" on storage.objects
  for insert with check (
    bucket_id = 'documentos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "documentos_update_own" on storage.objects;
create policy "documentos_update_own" on storage.objects
  for update using (
    bucket_id = 'documentos'
    and (storage.foldername(name))[1] = auth.uid()::text
  ) with check (
    bucket_id = 'documentos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "documentos_delete_own" on storage.objects;
create policy "documentos_delete_own" on storage.objects
  for delete using (
    bucket_id = 'documentos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Fim. Depois de rodar: ative Authentication → Email e teste com dois usuários.
