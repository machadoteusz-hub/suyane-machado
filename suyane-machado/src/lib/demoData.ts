import type { Collections } from '../types';

/**
 * Dados FICTÍCIOS da demonstração somente leitura.
 * Ficam só em memória (nunca em localStorage) e somem ao sair.
 */
const day = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

export const demoProfile = {
  id: 'demo',
  nome: 'Suyane Machado',
  especialidade: 'Psicologia Infantil',
  email: 'demo@suyane.exemplo',
};

export const demoCollections = (): Collections => ({
  patients: [
    { id: 'p1', nome: 'Alice Exemplo', data_nascimento: '2018-04-12', responsavel: 'Mariana Exemplo', telefone_responsavel: '(79) 90000-0001', diagnostico: 'TEA — hipótese em avaliação', escola: 'Escola Girassol (fictícia)', observacoes: 'Paciente fictícia para demonstração.', consentimento_lgpd: true, arquivado: false },
    { id: 'p2', nome: 'Theo Exemplo', data_nascimento: '2017-09-03', responsavel: 'Carlos Exemplo', telefone_responsavel: '(79) 90000-0002', diagnostico: 'Atraso de linguagem', escola: 'Escola Arco-Íris (fictícia)', observacoes: '', consentimento_lgpd: true, arquivado: false },
    { id: 'p3', nome: 'Luna Exemplo', data_nascimento: '2019-01-25', responsavel: 'Paula Exemplo', telefone_responsavel: '(79) 90000-0003', diagnostico: 'Ansiedade infantil', escola: '', observacoes: '', consentimento_lgpd: true, arquivado: false },
  ],
  evolutions: [
    { id: 'e1', patient_id: 'p1', data: day(-2), tipo: 'Sessão individual', descricao: 'Sessão fictícia: brincadeira estruturada com turnos e nomeação de emoções.', objetivos: 'Comunicação funcional e atenção compartilhada.', observacoes: 'Boa adesão às atividades.', proximos_passos: 'Introduzir cartões de escolha.' },
    { id: 'e2', patient_id: 'p2', data: day(-5), tipo: 'Sessão individual', descricao: 'Sessão fictícia: jogos de vocabulário e frases de duas palavras.', objetivos: 'Expansão de vocabulário.', observacoes: '', proximos_passos: 'Repetir com apoio visual.' },
  ],
  anamneses: [
    { id: 'a1', patient_id: 'p1', queixa_principal: 'Queixa fictícia de demonstração.', historico_gestacional: '', desenvolvimento: '', saude: '', rotina: '', escola_historico: '', observacoes: '' },
  ],
  school_logs: [
    { id: 's1', patient_id: 'p1', data: day(-1), nome_at: 'AT Exemplo', anotacoes: 'Observação escolar fictícia: participou da roda de conversa com apoio.' },
  ],
  reports: [
    { id: 'r1', patient_id: 'p1', data: day(-3), titulo: 'Relatório de acompanhamento (fictício)', tipo: 'Acompanhamento', status: 'rascunho', conteudo: 'Texto fictício de relatório para demonstração.\n\n- Avanços em comunicação\n- Manter rotina de sessões', resumo_ia: '' },
  ],
  documents: [],
  appointments: [
    { id: 'ap1', patient_id: 'p1', data: day(0), hora_inicio: '09:00', hora_fim: '09:50', tipo: 'Sessão individual', status: 'agendado', observacoes: '' },
    { id: 'ap2', patient_id: 'p2', data: day(0), hora_inicio: '10:00', hora_fim: '10:50', tipo: 'Sessão individual', status: 'agendado', observacoes: '' },
    { id: 'ap3', patient_id: 'p3', data: day(1), hora_inicio: '14:00', hora_fim: '14:50', tipo: 'Avaliação', status: 'agendado', observacoes: '' },
  ],
  team_payments: [
    { id: 't1', profissional: 'Profissional Exemplo', funcao: 'Acompanhante terapêutica', valor: 1200, data: day(-10), status: 'pago', observacoes: '' },
    { id: 't2', profissional: 'Outra Profissional Exemplo', funcao: 'Fonoaudióloga parceira', valor: 900, data: day(5), status: 'pendente', observacoes: '' },
  ],
});
