# Suyane Machado — Psicóloga Infantil

Plataforma de gestão clínica **mobile-first**, instalável como **Progressive Web App (PWA)**, desenvolvida para apoiar a rotina de uma equipe de psicologia infantil.

O sistema centraliza o cadastro de pacientes, prontuários, registros clínicos e escolares, relatórios, agenda e pagamentos. Também oferece uma funcionalidade de resumo de relatórios com inteligência artificial.

## Tecnologias

| Camada | Tecnologias |
|---|---|
| Frontend | React, Vite, TypeScript, Tailwind CSS e Framer Motion |
| Backend e dados | Supabase Auth, PostgreSQL, Row Level Security (RLS) e Storage |
| Inteligência Artificial | Função serverless na Vercel integrada à Anthropic |
| Hospedagem | Vercel |
| Aplicação | Progressive Web App (PWA) |

> Os planos gratuitos dos serviços podem ser suficientes para começar, dependendo dos limites e das condições vigentes de cada plataforma.

## Funcionalidades

- Cadastro e gerenciamento de pacientes;
- Prontuários e evoluções clínicas;
- Anamneses;
- Registros diários escolares;
- Emissão e gerenciamento de relatórios;
- Agenda de atendimentos;
- Gestão de pagamentos da equipe;
- Upload privado de documentos;
- Resumo de relatórios com inteligência artificial;
- Instalação como Progressive Web App (PWA);
- Exportação de dados da conta;
- Solicitação de exclusão dos dados da conta.

## Estrutura do projeto

```text
api/
  summarize.ts          # Função serverless para resumo com IA

public/
  icon-512.png
  logo-suyane.png
  manifest.webmanifest
  simbolo-suyane.png
  sw.js                 # Service worker

src/
  config.ts             # Nome, logo e paleta da marca
  store.tsx             # Sessão, dados, operações e notificações
  components/           # Componentes da interface
  pages/                # Páginas da aplicação

supabase/
  schema.sql            # Tabelas, políticas, trigger e bucket

.env.example            # Modelo das variáveis de ambiente
```

A identidade visual da aplicação — nome, logotipo e paleta de cores — é configurada em `src/config.ts`. Os arquivos de imagem ficam no diretório `public/`.

## Requisitos

Antes de iniciar, certifique-se de possuir:

- [Node.js](https://nodejs.org/) e npm;
- Conta no [Supabase](https://supabase.com/);
- Conta na [Vercel](https://vercel.com/);
- Chave de API da [Anthropic](https://console.anthropic.com/), caso queira utilizar o recurso de resumo com IA.

## Instalação e execução local

### 1. Instalar as dependências

Na pasta raiz do projeto, onde está localizado o arquivo `package.json`, execute:

```bash
npm install
```

### 2. Configurar as variáveis de ambiente

Crie um arquivo `.env` a partir do modelo disponibilizado:

**Linux/macOS:**

```bash
cp .env.example .env
```

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

Preencha o arquivo `.env` com as variáveis necessárias, conforme a seção [Configuração do Supabase](#configuração-do-supabase).

### 3. Iniciar o servidor de desenvolvimento

```bash
npm run dev
```

### 4. Gerar a versão de produção

```bash
npm run build
```

A função `/api/summarize` é executada como uma função serverless na Vercel.

Para testá-la localmente, utilize:

```bash
vercel dev
```

O restante da aplicação pode ser executado separadamente com `npm run dev`.

## Configuração do Supabase

### 1. Criar o projeto

Acesse o [Supabase](https://supabase.com/) e crie um novo projeto.

Para dados de saúde de crianças, recomenda-se selecionar a região **South America (São Paulo)**, considerando a localização dos dados.

Armazene a senha do banco de dados em um gerenciador de senhas. Nunca a adicione ao código-fonte ou a envie para o GitHub.

### 2. Criar as tabelas e configurar o Storage

No painel do Supabase:

1. Acesse **SQL Editor**.
2. Selecione **New query**.
3. Abra o arquivo `supabase/schema.sql`.
4. Copie seu conteúdo para o editor SQL.
5. Execute o script.

O arquivo configura:

- Tabelas do banco de dados;
- Políticas de Row Level Security (RLS);
- Trigger de criação de perfil;
- Bucket privado para armazenamento de documentos.

### 3. Ativar a autenticação

Em **Authentication → Providers**, habilite o provedor **Email** para autenticação por e-mail e senha.

Caso a confirmação por e-mail esteja habilitada, configure as URLs após publicar a aplicação:

1. Acesse **Authentication → URL Configuration**.
2. Informe a URL publicada em **Site URL**.
3. Adicione a mesma URL em **Redirect URLs**.

Essa configuração permite que links de confirmação e recuperação de senha retornem ao endereço correto da aplicação.

### 4. Configurar as variáveis de ambiente

Em **Project Settings → API**, obtenha a URL do projeto e a chave pública `anon`.

Configure as seguintes variáveis:

| Variável | Origem | Exposição |
|---|---|---|
| `VITE_SUPABASE_URL` | Supabase: Project URL | Permitida no navegador |
| `VITE_SUPABASE_ANON_KEY` | Supabase: chave anon | Permitida no navegador, com proteção RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase: chave service_role | Exclusivamente no servidor |
| `ANTHROPIC_API_KEY` | Console da Anthropic | Exclusivamente no servidor |
| `ANTHROPIC_MODEL` | Configuração opcional | Exclusivamente no servidor |
| `AI_DAILY_LIMIT` | Configuração opcional | Limite diário de resumos |

O limite padrão de resumos com IA é de **20 por dia por usuária**, caso a variável `AI_DAILY_LIMIT` não seja configurada.

> **Importante:** Nunca exponha `SUPABASE_SERVICE_ROLE_KEY` ou `ANTHROPIC_API_KEY` no navegador ou no repositório. O arquivo `.env` não deve ser enviado ao GitHub.

## Publicação na Vercel

### 1. Enviar o projeto para o GitHub

Certifique-se de que o projeto esteja em um repositório GitHub atualizado.

### 2. Importar o projeto na Vercel

1. Acesse a [Vercel](https://vercel.com/).
2. Selecione **Add New → Project**.
3. Importe o repositório do GitHub.
4. Confirme as configurações de build.

Configurações esperadas para o Vite:

| Configuração | Valor |
|---|---|
| Build Command | `npm run build` |
| Output Directory | `dist` |

### 3. Configurar as variáveis de ambiente

Em **Settings → Environment Variables**, cadastre:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
ANTHROPIC_API_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

Opcionalmente:

```env
ANTHROPIC_MODEL=
AI_DAILY_LIMIT=20
```

### 4. Realizar o deploy

Após configurar as variáveis:

1. Faça o deploy do projeto.
2. Aguarde a conclusão da compilação.
3. Acesse a URL disponibilizada pela Vercel.
4. Configure a URL publicada no Supabase, conforme as instruções de autenticação.

A Vercel disponibiliza automaticamente a função `api/summarize.ts` na rota:

```text
/api/summarize
```

### Modo de demonstração

Sem as variáveis `VITE_SUPABASE_*`, a aplicação abre em modo de configuração pendente, disponibilizando uma demonstração somente para leitura com dados fictícios.

## Atualizações no GitHub

Para enviar alterações ao repositório, execute os comandos na pasta do projeto:

### 1. Verificar as alterações

```bash
git status
```

### 2. Adicionar e registrar as alterações

```bash
git add .
git commit -m "Atualiza aplicação"
```

### 3. Enviar para o GitHub

```bash
git push -u origin main
```

### Resolver divergências com o repositório remoto

Caso o GitHub informe que existem alterações remotas ainda não disponíveis localmente:

```bash
git pull --rebase origin main
git push -u origin main
```

Se ocorrerem conflitos:

1. Abra os arquivos indicados pelo Git.
2. Resolva manualmente os conflitos.
3. Marque os arquivos como resolvidos.
4. Continue o rebase.

```bash
git add .
git rebase --continue
git push -u origin main
```

> Se o Git informar que os históricos dos repositórios são independentes, não utilize `git push --force` sem antes verificar se existem alterações importantes no repositório remoto.

## Testes antes de utilizar dados reais

Antes de cadastrar pacientes reais, realize os seguintes testes:

- [ ] Criar a conta da profissional.
- [ ] Cadastrar um paciente fictício.
- [ ] Encerrar a sessão e entrar com uma segunda conta.
- [ ] Confirmar que a segunda conta não consegue visualizar os dados da primeira.
- [ ] Testar login e recuperação de senha.
- [ ] Testar upload e acesso aos documentos.
- [ ] Testar exportação de relatórios e dados.
- [ ] Testar o resumo com IA, caso esteja configurado.
- [ ] Confirmar o funcionamento das políticas RLS.
- [ ] Excluir os dados fictícios antes de iniciar o uso real.

## Privacidade e LGPD

Como a aplicação lida com informações clínicas e dados pessoais de crianças, a segurança e a privacidade devem ser tratadas como requisitos fundamentais.

Medidas previstas na aplicação:

- Cadastro somente dos dados necessários para a finalidade do atendimento;
- Registro do consentimento do responsável legal;
- Políticas RLS para restringir o acesso aos registros de cada usuária;
- Armazenamento de documentos em bucket privado;
- Acesso a documentos por meio de links temporários assinados;
- Proteção das chaves `SUPABASE_SERVICE_ROLE_KEY` e `ANTHROPIC_API_KEY` no servidor;
- Anonimização de nomes e documentos antes do envio de conteúdo para a Anthropic, conforme a implementação do projeto;
- Exportação dos dados da conta em formato JSON;
- Solicitação de exclusão dos dados pela área **Privacidade e LGPD**.

### Utilização da inteligência artificial

O recurso de resumo com IA é destinado exclusivamente ao apoio na organização e compreensão de relatórios.

Os resumos gerados não substituem a avaliação, a interpretação ou o julgamento clínico da profissional responsável.

### Recomendações de segurança

- Não cadastre dados reais antes de testar as permissões com contas distintas.
- Não compartilhe credenciais ou chaves privadas.
- Não publique arquivos `.env`.
- Revise periodicamente as políticas RLS e as permissões do Storage.
- Avalie os fluxos de consentimento, retenção e exclusão de dados.
- Verifique se os dados enviados a serviços externos estão adequadamente protegidos.

> A implementação de medidas técnicas de segurança não garante, isoladamente, conformidade integral com a LGPD. A aplicação deve passar por avaliação de segurança, privacidade e adequação jurídica antes de ser utilizada em produção com dados reais.

## Licença

Defina uma licença para o projeto antes de permitir que terceiros reutilizem, modifiquem ou distribuam seu código.

Até que uma licença seja definida, não presuma que o código esteja disponível para reutilização irrestrita.

---

**Suyane Machado — Psicóloga Infantil**

Plataforma de gestão clínica desenvolvida para apoiar a organização, a administração e a rotina de atendimentos em psicologia infantil.
