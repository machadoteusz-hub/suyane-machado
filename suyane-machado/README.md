# Suyane Machado — Psicóloga Infantil

Plataforma de gestão clínica mobile-first (PWA instalável) para cadastro de
pacientes, evoluções, anamneses, registro diário escolar, relatórios,
prontuário, agenda e pagamento da equipe — com resumo de relatórios por IA.

**Stack:** React + Vite + TypeScript + Tailwind CSS + Framer Motion ·
Supabase (Auth + Postgres com Row Level Security + Storage) ·
Vercel (hospedagem + função serverless da IA). Custo zero nos planos gratuitos.

A marca (nome, logo e paleta) fica em um único arquivo: `src/config.ts`
(logo e símbolo em `public/`).

---

## Passo a passo para colocar no ar

### 1. Criar o projeto no Supabase

1. Acesse [supabase.com](https://supabase.com) e crie uma conta/projeto.
2. Escolha a região **South America (São Paulo)** — dados de saúde de crianças
   devem ficar no Brasil (LGPD).
3. Guarde a senha do banco em um cofre de senhas (não vai para o código).

### 2. Criar as tabelas, RLS e Storage

1. No painel do Supabase, abra **SQL Editor → New query**.
2. Cole todo o conteúdo de [`supabase/schema.sql`](supabase/schema.sql) e clique em **Run**.
   Isso cria: `profiles`, `patients`, `evolutions`, `anamneses`, `school_logs`,
   `reports`, `documents`, `appointments`, `team_payments`, `ai_usage`,
   as políticas de Row Level Security (cada terapeuta só acessa os próprios
   registros), o trigger que cria o perfil no cadastro e o bucket privado
   `documentos` com políticas por usuária.
3. O SQL é idempotente: rodar de novo não apaga os dados.

### 3. Ativar a autenticação

1. **Authentication → Providers → Email**: deixe habilitado
   (e-mail + senha). Se quiser confirmação por e-mail, mantenha
   “Confirm email” ligado.
2. Depois de publicar na Vercel (passo 5), volte em
   **Authentication → URL Configuration** e informe a URL do site como
   **Site URL** (e adicione-a em Redirect URLs). É isso que faz o link de
   “Esqueci minha senha” voltar para o site certo.

### 4. Pegar as chaves

Em **Project Settings → API**:

| Chave | Onde vai | Pode ir para o navegador? |
|---|---|---|
| Project URL | `VITE_SUPABASE_URL` | Sim |
| `anon` public | `VITE_SUPABASE_ANON_KEY` | Sim (a proteção é o RLS) |
| `service_role` | `SUPABASE_SERVICE_ROLE_KEY` | **Nunca** — só servidor |
| Anthropic (console.anthropic.com) | `ANTHROPIC_API_KEY` | **Nunca** — só servidor |

Veja [`.env.example`](.env.example).

### 5. Publicar na Vercel

1. Suba este código para um repositório no GitHub.
2. Em [vercel.com](https://vercel.com): **Add New → Project** e importe o repositório.
   O framework **Vite** é detectado automaticamente (`npm run build`, saída `dist`).
3. Em **Settings → Environment Variables**, cadastre:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `ANTHROPIC_API_KEY` (somente servidor)
   - `SUPABASE_SERVICE_ROLE_KEY` (somente servidor)
   - Opcional: `ANTHROPIC_MODEL` e `AI_DAILY_LIMIT` (padrão: 20 resumos/dia por usuária)
4. Faça o **Deploy**. A função `api/summarize.ts` vira automaticamente a rota
   `/api/summarize` (serverless).
5. Volte ao passo 3.2 e informe a URL publicada no Supabase Auth.

> Sem as variáveis `VITE_SUPABASE_*`, o site abre em modo de
> **configuração pendente** com uma demonstração somente leitura
> (dados fictícios) — útil para conferir o visual antes de conectar.

### 6. Testar o RLS com dois usuários (obrigatório antes de dados reais)

1. Crie a conta da Suyane e cadastre um paciente **fictício**.
2. Saia, crie uma segunda conta com outro e-mail e confirme que ela
   **não enxerga** o paciente da primeira (lista vazia).
3. Teste também: login, recuperação de senha, upload de documento,
   exportação de relatório em PDF e o **Resumir com IA**.
4. Apague os dados fictícios. Só então cadastre pacientes reais.

---

## Rodar localmente

```bash
npm install
cp .env.example .env   # preencha com as suas chaves
npm run dev
```

Build de produção:

```bash
npm run build
```

> A função `/api/summarize` roda na Vercel. Localmente, use `vercel dev`
> se quiser testar o resumo com IA; sem isso, o restante do site funciona
> normalmente com `npm run dev`.

## Privacidade (LGPD)

- Dados de saúde de crianças: trate com o mínimo necessário e registre o
  consentimento do responsável no cadastro do paciente.
- Nenhum dado clínico vai para `localStorage` — só tema e posição do botão
  flutuante. A demonstração usa dados fictícios apenas em memória.
- Arquivos ficam em bucket **privado**, acessados por links assinados
  temporários, em pastas separadas por usuária.
- O resumo com IA anonimiza nomes/documentos antes do envio, a chave da
  Anthropic fica só no servidor e há limite diário por usuária.
  O resumo é um apoio e não substitui o julgamento clínico.
- Na área **Privacidade e LGPD** do site é possível exportar (JSON) e
  excluir todos os dados da conta.

## Estrutura

```
src/
  config.ts          # marca: nome, logo, paleta (troque aqui)
  store.tsx          # sessão, dados, CRUD, upload, toasts
  components/        # modais, formulários, botão flutuante, painel de IA
  pages/             # acesso, pacientes, registros, agenda, financeiro…
api/summarize.ts     # função serverless do resumo com IA (Anthropic)
supabase/schema.sql  # tabelas + RLS + trigger + bucket privado
public/              # logo, símbolo, manifest PWA, service worker
```
