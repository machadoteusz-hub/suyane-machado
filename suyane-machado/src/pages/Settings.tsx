import { useState } from 'react';
import { Download, ShieldCheck, Trash2 } from 'lucide-react';
import { Confirm, SectionTitle } from '../components/ui';
import { useStore } from '../store';
import { brand } from '../config';
import type { TableName } from '../types';

export function PrivacyPage() {
  const { data, profile, remove, signOut, toast } = useStore();
  const demo = false;
  const [confirmDelete, setConfirmDelete] = useState(false);

  const exportData = () => {
    const payload = { exportado_em: new Date().toISOString(), perfil: profile, dados: data };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meus-dados-suyane-machado.json';
    a.click();
    URL.revokeObjectURL(url);
    toast('Exportação gerada.');
  };

  const deleteAll = async () => {
    const tables: TableName[] = ['documents', 'reports', 'school_logs', 'anamneses', 'evolutions', 'appointments', 'team_payments', 'patients'];
    for (const table of tables) {
      for (const row of data[table]) await remove(table, row.id);
    }
    toast('Dados excluídos. Você foi desconectada.');
    await signOut();
  };

  return (
    <div className="space-y-4">
      <SectionTitle>Privacidade e LGPD</SectionTitle>
      <article className="card space-y-3 p-6 font-medium leading-relaxed">
        <h2 className="flex items-center gap-2 text-lg font-bold"><ShieldCheck className="text-terracota" /> Política de privacidade</h2>
        <p>Esta plataforma é usada por {brand.name} ({brand.subtitle}) para organizar o acompanhamento terapêutico de crianças, com o mínimo de dados necessário para o cuidado clínico.</p>
        <p><strong>Quais dados:</strong> cadastro do paciente, responsável e contato, evoluções, anamneses, registros escolares, relatórios, documentos, agenda e pagamentos da equipe.</p>
        <p><strong>Base e consentimento:</strong> o tratamento ocorre para a prestação do serviço de saúde e com consentimento do responsável, registrado no cadastro do paciente.</p>
        <p><strong>Segurança:</strong> os dados ficam no Supabase com Row Level Security (cada terapeuta acessa somente os próprios registros), arquivos em bucket privado e acesso por login. Nenhum dado clínico é guardado no navegador — apenas preferências como tema e posição do botão de acesso rápido.</p>
        <p><strong>Resumo com IA:</strong> antes do envio, nomes e documentos são removidos do texto. O resumo é um apoio e não substitui o julgamento clínico.</p>
        <p><strong>Seus direitos:</strong> você pode exportar e excluir os dados abaixo, além de solicitar correção ou informações pelo contato da profissional.</p>
      </article>

      <div className="card flex flex-wrap gap-3 p-6">
        <button className="btn-primary" onClick={exportData} disabled={demo}><Download size={17} /> Exportar meus dados (JSON)</button>
        <button className="btn-ghost text-[#8f2f1d]" onClick={() => setConfirmDelete(true)} disabled={demo}><Trash2 size={17} /> Excluir todos os dados</button>
        {demo && <p className="w-full text-sm font-semibold opacity-70">Na demonstração, exportação e exclusão ficam desativadas.</p>}
      </div>

      <Confirm open={confirmDelete} title="Excluir todos os dados?"
        text="Pacientes, registros, agenda, documentos e pagamentos serão excluídos permanentemente. Exporte uma cópia antes, se precisar."
        onClose={() => setConfirmDelete(false)} onConfirm={deleteAll} />
    </div>
  );
}

export function GuidePage() {
  const steps: Array<[string, string]> = [
    ['1. Criar o projeto no Supabase', 'Em supabase.com, crie um projeto na região South America (São Paulo). Guarde a senha do banco em local seguro.'],
    ['2. Rodar o SQL', 'No painel do Supabase, abra SQL Editor, cole todo o conteúdo de supabase/schema.sql do repositório e execute. Isso cria tabelas, RLS, trigger de perfil e o bucket privado de documentos.'],
    ['3. Ativar o Auth', 'Em Authentication → Providers, deixe Email habilitado. Em Authentication → URL Configuration, informe a URL do site publicado (Vercel) como Site URL para a recuperação de senha funcionar.'],
    ['4. Variáveis na Vercel', 'Em Settings → Environment Variables: VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY (públicas), ANTHROPIC_API_KEY e SUPABASE_SERVICE_ROLE_KEY (somente servidor). Nunca coloque as chaves de servidor no código.'],
    ['5. Publicar', 'Importe o repositório na Vercel (framework Vite) e faça o deploy. Cada push na branch principal publica uma nova versão.'],
    ['6. Testar o RLS com dois usuários', 'Crie duas contas, cadastre um paciente fictício em cada uma e confirme que uma não enxerga os dados da outra. Só depois disso cadastre dados reais.'],
  ];
  return (
    <div>
      <SectionTitle>Guia de implantação</SectionTitle>
      <div className="grid gap-3">
        {steps.map(([title, text]) => (
          <article key={title} className="card p-5">
            <h2 className="font-bold text-[#9c5a2e] dark:text-rosa">{title}</h2>
            <p className="mt-1 font-medium leading-relaxed">{text}</p>
          </article>
        ))}
      </div>
      <p className="mt-4 font-semibold opacity-70">O passo a passo completo está no README.md do repositório.</p>
    </div>
  );
}
