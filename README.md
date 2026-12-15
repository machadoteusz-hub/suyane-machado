Suyane Machado — Psicóloga Infantil
Plataforma de gestão clínica mobile-first e instalável como PWA, desenvolvida para apoiar a rotina de uma equipe de psicologia infantil.

O sistema reúne cadastro de pacientes, prontuários, registros clínicos e escolares, relatórios, agenda e pagamentos. Também inclui uma função de resumo de relatórios com IA.

Tecnologias
Frontend: React, Vite, TypeScript, Tailwind CSS e Framer Motion
Backend e dados: Supabase Auth, PostgreSQL, Row Level Security (RLS) e Storage
IA: função serverless na Vercel integrada à Anthropic
Hospedagem: Vercel
Os planos gratuitos dos serviços podem ser suficientes para começar, conforme os limites e as condições vigentes de cada plataforma.

Funcionalidades
Cadastro e gestão de pacientes
Prontuário e evoluções clínicas
Anamneses
Registro diário escolar
Relatórios
Agenda
Gestão de pagamentos da equipe
Upload privado de documentos
Resumo de relatórios com IA
Instalação como Progressive Web App (PWA)
Exportação e exclusão dos dados da conta
Estrutura do projeto
text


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
A marca — nome, logo e paleta — é configurada em src/config.ts. Os arquivos de imagem ficam em public/.

Requisitos
Node.js e npm
Conta no Supabase
Conta na Vercel
Chave da Anthropic, caso queira usar o resumo com IA
Rodar localmente
Na pasta do projeto — aquela que contém o arquivo package.json — instale as dependências:

bash


npm install
Crie o arquivo de ambiente a partir do modelo:

bash


cp .env.example .env
No Windows PowerShell, use:

powershell


Copy-Item .env.example .env
Preencha o .env com as variáveis necessárias e inicie o servidor local:

bash


npm run dev
Para gerar a versão de produção:

bash


npm run build
A função /api/summarize é executada como função serverless na Vercel. Para testá-la localmente, use vercel dev. O restante da aplicação pode ser executado com npm run dev.

Configuração do Supabase
1. Criar o projeto
Crie um projeto no Supabase. Para dados de saúde de crianças, prefira a região South America (São Paulo).

Guarde a senha do banco em um gerenciador de senhas. Ela não deve ser adicionada ao código nem enviada ao GitHub.

2. Criar as tabelas e configurar o Storage
No painel do Supabase, abra SQL Editor → New query e execute o conteúdo de:

text


supabase/schema.sql
O arquivo configura as tabelas, as políticas de Row Level Security (RLS), o trigger de criação de perfil e o bucket privado para documentos.

3. Ativar a autenticação
Em Authentication → Providers, habilite o provedor Email para autenticação com e-mail e senha.

Se a confirmação por e-mail estiver habilitada, configure as URLs depois de publicar o site:

Acesse Authentication → URL Configuration.
Informe a URL publicada em Site URL.
Adicione a URL em Redirect URLs.
Isso permite que links como o de recuperação de senha retornem ao endereço correto da aplicação.

4. Configurar as variáveis de ambiente
Em Project Settings → API, obtenha a URL do projeto e a chave pública anon. Use também o arquivo .env.example como referência.




Variável	Onde obter	Exposição
VITE_SUPABASE_URL	Supabase: Project URL	Pode ser usada no navegador
VITE_SUPABASE_ANON_KEY	Supabase: chave anon	Pode ser usada no navegador; o acesso deve ser protegido por RLS
SUPABASE_SERVICE_ROLE_KEY	Supabase: chave service_role	Somente no servidor
ANTHROPIC_API_KEY	Console da Anthropic	Somente no servidor
ANTHROPIC_MODEL	Configuração opcional	Opcional
AI_DAILY_LIMIT	Configuração opcional	Opcional; padrão de 20 resumos por dia por usuária
Nunca exponha SUPABASE_SERVICE_ROLE_KEY ou ANTHROPIC_API_KEY no navegador ou no repositório. Não envie o arquivo .env para o GitHub.

Publicar na Vercel
Envie o código para um repositório no GitHub.
Na Vercel, selecione Add New → Project e importe o repositório.
Confirme as configurações de build. O Vite normalmente é detectado automaticamente:
Comando de build: npm run build
Diretório de saída: dist
Em Settings → Environment Variables, cadastre as variáveis necessárias:
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
ANTHROPIC_API_KEY
SUPABASE_SERVICE_ROLE_KEY
Opcionalmente, ANTHROPIC_MODEL e AI_DAILY_LIMIT
Faça o deploy.
Configure a URL publicada na seção de autenticação do Supabase, conforme descrito acima.
Na Vercel, api/summarize.ts é disponibilizada como a rota /api/summarize.

Sem as variáveis VITE_SUPABASE_*, o site abre em modo de configuração pendente, com uma demonstração somente de leitura e dados fictícios.

Enviar alterações para o GitHub
Na pasta do projeto, confira o estado do repositório e envie as alterações:

bash


git status
git add .
git commit -m "Atualiza aplicação"
git push -u origin main
Se o GitHub informar que o repositório remoto tem alterações que ainda não existem localmente, atualize sua cópia antes de enviar:

bash


git pull --rebase origin main
git push -u origin main
Se houver conflitos, resolva-os nos arquivos indicados pelo Git, marque os arquivos como resolvidos e continue o rebase:

bash


git add .
git rebase --continue
git push -u origin main
Se o Git informar que as histórias dos repositórios são independentes, não use git push --force sem antes confirmar que não vai sobrescrever alterações importantes do repositório remoto.

Testes antes de usar dados reais
Antes de cadastrar pacientes reais:

Crie a conta da profissional e cadastre um paciente fictício.
Saia e entre com uma segunda conta.
Confirme que a segunda conta não consegue visualizar os dados da primeira.
Teste login, recuperação de senha, upload de documentos e exportação de relatórios.
Teste o resumo com IA, se estiver configurado.
Apague os dados fictícios antes de iniciar o uso real.
Privacidade e LGPD
Cadastre somente os dados necessários e registre o consentimento do responsável.
As políticas RLS devem restringir os registros de cada usuária.
Os documentos ficam em um bucket privado e são acessados por links temporários assinados.
A chave da Anthropic e a chave service_role devem permanecer no servidor.
O resumo com IA anonimiza nomes e documentos antes do envio, conforme a implementação do projeto. Ele serve como apoio e não substitui o julgamento clínico.
A demonstração utiliza dados fictícios em memória.
A aplicação permite exportar os dados da conta em JSON e solicitar sua exclusão pela área Privacidade e LGPD.
Não cadastre dados reais antes de testar as permissões com contas distintas.
Licença
Defina uma licença para o projeto antes de permitir que terceiros reutilizem ou distribuam o código.
