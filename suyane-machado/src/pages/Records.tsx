import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Bold, Download, FileUp, Heading2, List, Pencil, Plus, Printer, Search, Sparkles, Trash2 } from 'lucide-react';
import { Confirm, Empty, FormModal, Modal, SectionTitle, type FieldDef } from '../components/ui';
import { AiPanel } from '../components/AiPanel';
import { useStore } from '../store';
import { brand } from '../config';
import { escapeHtml, formatDate, todayISO } from '../lib/utils';
import type { ClinicalRecord, TableName } from '../types';

export type RecordKind = 'evolutions' | 'school_logs' | 'reports' | 'documents' | 'anamneses';

const CONFIG: Record<string, { title: string; empty: string; fields: FieldDef[]; main: string; sub: string[] }> = {
  evolutions: {
    title: 'Evoluções', empty: 'Nenhuma evolução registrada ainda', main: 'descricao',
    sub: ['objetivos', 'observacoes', 'proximos_passos'],
    fields: [
      { name: 'data', label: 'Data', type: 'date', required: true },
      { name: 'tipo', label: 'Tipo de atendimento', type: 'select', options: ['Sessão individual', 'Avaliação', 'Orientação aos pais', 'Atendimento escolar', 'Online'] },
      { name: 'descricao', label: 'Descrição da sessão', type: 'textarea', rows: 5, required: true },
      { name: 'objetivos', label: 'Objetivos trabalhados', type: 'textarea', rows: 3 },
      { name: 'observacoes', label: 'Observações', type: 'textarea', rows: 3 },
      { name: 'proximos_passos', label: 'Próximos passos', type: 'textarea', rows: 3 },
    ],
  },
  school_logs: {
    title: 'Registro Diário Escolar', empty: 'Nenhum registro escolar ainda', main: 'anotacoes', sub: [],
    fields: [
      { name: 'data', label: 'Data', type: 'date', required: true },
      { name: 'nome_at', label: 'Nome do AT (acompanhante terapêutico)', required: true },
      { name: 'anotacoes', label: 'Anotações do dia', type: 'textarea', rows: 6, required: true },
    ],
  },
  reports: {
    title: 'Relatórios', empty: 'Nenhum relatório ainda', main: 'conteudo', sub: ['resumo_ia'],
    fields: [
      { name: 'titulo', label: 'Título', required: true },
      { name: 'data', label: 'Data', type: 'date', required: true },
      { name: 'tipo', label: 'Tipo', type: 'select', options: ['Acompanhamento', 'Avaliação', 'Escolar', 'Encaminhamento', 'Devolutiva'] },
      { name: 'status', label: 'Status', type: 'select', options: ['rascunho', 'finalizado'] },
      { name: 'conteudo', label: 'Conteúdo (use ## para título, **negrito** e - para listas)', type: 'textarea', rows: 10, required: true },
    ],
  },
};

const LABELS: Record<string, string> = {
  objetivos: 'Objetivos', observacoes: 'Observações', proximos_passos: 'Próximos passos', resumo_ia: 'Resumo com IA',
};

function printReport(report: ClinicalRecord, patient: string) {
  const win = window.open('', '_blank');
  if (!win) return;
  const body = escapeHtml(String(report.conteudo ?? ''))
    .replace(/^##\s?(.*)$/gm, '<h2>$1</h2>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/^- (.*)$/gm, '• $1')
    .replace(/\n/g, '<br/>');
  win.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${escapeHtml(String(report.titulo ?? 'Relatório'))}</title>
    <style>body{font-family:Georgia,serif;color:#3B2417;padding:40px;line-height:1.6}header{text-align:center;border-bottom:2px solid #E5C8B8;padding-bottom:16px}img{width:260px}h1{color:#B9703D}</style></head>
    <body><header><img src="${brand.logo}" alt=""/><p>${brand.subtitle}</p></header>
    <h1>${escapeHtml(String(report.titulo ?? 'Relatório'))}</h1>
    <p><strong>Paciente:</strong> ${escapeHtml(patient)} &nbsp; <strong>Data:</strong> ${formatDate(report.data)}</p>
    <div>${body}</div>
    <script>window.onload=()=>window.print()</script></body></html>`);
  win.document.close();
}

export function RecordsPage({ kind, patientId, onOpenPatient }: {
  kind: Exclude<RecordKind, 'anamneses'>;
  patientId?: string;
  onOpenPatient?: (id: string) => void;
}) {
  const { data, save, remove, toast, patientName, uploadFile, signedUrl } = useStore();
  const [search, setSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(patientId ?? '');
  const [editing, setEditing] = useState<ClinicalRecord | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<ClinicalRecord | null>(null);
  const [aiFor, setAiFor] = useState<ClinicalRecord | null>(null);
  const [docOpen, setDocOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const attachReportRef = useRef<ClinicalRecord | null>(null);

  useEffect(() => { if (patientId) setSelectedPatient(patientId); }, [patientId]);

  const isDocs = kind === 'documents';
  const config = CONFIG[kind];
  const rows = useMemo(() => {
    const all = data[kind as TableName] ?? [];
    return all.filter((r) => {
      if (selectedPatient && r.patient_id !== selectedPatient) return false;
      if (!search) return true;
      const hay = `${patientName(r.patient_id)} ${r.titulo ?? ''} ${r.especialidade ?? ''} ${r.descricao ?? ''} ${r.conteudo ?? ''}`.toLowerCase();
      return hay.includes(search.toLowerCase());
    });
  }, [data, kind, selectedPatient, search, patientName]);

  const openNew = () => { setEditing(null); setFormOpen(true); };
  const defaults = kind === 'reports'
    ? { data: todayISO(), status: 'rascunho', tipo: 'Acompanhamento' }
    : { data: todayISO(), tipo: 'Sessão individual' };

  const handleFile = async (file: File, report?: ClinicalRecord | null, meta?: Record<string, unknown>) => {
    const pid = (meta?.patient_id as string) || selectedPatient || (report?.patient_id as string) || null;
    const path = await uploadFile(file, pid);
    if (!path) return false;
    const saved = await save('documents', {
      patient_id: pid, report_id: report?.id ?? null,
      titulo: (meta?.titulo as string) || file.name,
      especialidade: (meta?.especialidade as string) || 'Psicologia Infantil',
      arquivo_path: path, arquivo_nome: file.name,
    });
    if (saved) toast('Arquivo enviado com segurança.');
    return Boolean(saved);
  };

  return (
    <div>
      <SectionTitle action={
        <button className="btn-primary" onClick={() => (isDocs ? setDocOpen(true) : openNew())}>
          <Plus size={18} /> {isDocs ? 'Enviar documento' : kind === 'evolutions' ? 'Nova evolução' : 'Novo registro'}
        </button>
      }>
        {isDocs ? 'Prontuário' : config.title}
      </SectionTitle>

      <div className="mb-4 grid gap-2 sm:grid-cols-2">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 opacity-50" size={18} />
          <input className="input pl-11" placeholder="Buscar…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input" value={selectedPatient} onChange={(e) => setSelectedPatient(e.target.value)} aria-label="Filtrar por paciente">
          <option value="">Todos os pacientes</option>
          {data.patients.filter((p) => !p.arquivado).map((p) => <option key={p.id} value={p.id}>{String(p.nome)}</option>)}
        </select>
      </div>

      {rows.length === 0 ? (
        <Empty text={isDocs ? 'Nenhum documento no prontuário ainda.' : config.empty}
          actionLabel={kind === 'evolutions' ? 'Registrar primeira sessão' : undefined}
          onAction={kind === 'evolutions' ? openNew : undefined} />
      ) : (
        <div className="grid gap-3">
          {rows.map((r, i) => (
            <motion.article key={r.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <button className="text-left font-bold text-[#9c5a2e] underline-offset-2 hover:underline dark:text-rosa"
                    onClick={() => r.patient_id && onOpenPatient?.(String(r.patient_id))}>
                    {patientName(r.patient_id)}
                  </button>
                  <p className="text-sm font-semibold opacity-70">
                    {formatDate(r.data ?? r.created_at)}
                    {r.tipo ? ` • ${String(r.tipo)}` : ''}{r.nome_at ? ` • AT: ${String(r.nome_at)}` : ''}
                    {r.especialidade ? ` • ${String(r.especialidade)}` : ''}
                  </p>
                </div>
                {r.status ? <span className="chip">{String(r.status)}</span> : null}
              </div>

              {isDocs ? (
                <p className="mt-2 font-semibold">{String(r.titulo ?? r.arquivo_nome ?? 'Documento')}</p>
              ) : (
                <>
                  {r.titulo ? <h3 className="mt-2 font-bold">{String(r.titulo)}</h3> : null}
                  <p className="mt-2 whitespace-pre-wrap font-medium leading-relaxed">{String(r[config.main] ?? '')}</p>
                  {config.sub.map((f) => r[f] ? (
                    <p key={f} className="mt-3 whitespace-pre-wrap rounded-2xl bg-nude p-3 text-sm font-medium dark:bg-[#2b1a10]">
                      <strong>{LABELS[f] ?? f}:</strong> {String(r[f])}
                    </p>
                  ) : null)}
                </>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {!isDocs && (
                  <>
                    <button className="btn-ghost" onClick={() => { setEditing(r); setFormOpen(true); }}><Pencil size={16} /> Editar</button>
                    <button className="btn-ghost" onClick={() => setAiFor(r)}><Sparkles size={16} /> Resumir com IA</button>
                  </>
                )}
                {kind === 'reports' && (
                  <>
                    <button className="btn-ghost" onClick={() => printReport(r, patientName(r.patient_id))}><Printer size={16} /> Exportar PDF</button>
                    <button className="btn-ghost" onClick={() => { attachReportRef.current = r; fileRef.current?.click(); }}><FileUp size={16} /> Anexar arquivo</button>
                  </>
                )}
                {isDocs && r.arquivo_path ? (
                  <button className="btn-ghost" onClick={async () => {
                    const url = await signedUrl(String(r.arquivo_path));
                    if (url) window.open(url, '_blank'); else toast('Não foi possível gerar o link do arquivo.', 'erro');
                  }}><Download size={16} /> Baixar</button>
                ) : null}
                <button className="btn-ghost text-[#8f2f1d]" onClick={() => setDeleting(r)}><Trash2 size={16} /> Excluir</button>
              </div>
            </motion.article>
          ))}
        </div>
      )}

      <input ref={fileRef} type="file" className="hidden" onChange={async (e) => {
        const file = e.target.files?.[0];
        if (file) await handleFile(file, attachReportRef.current);
        e.target.value = '';
      }} />

      {!isDocs && (
        <FormModal open={formOpen} title={editing ? `Editar ${config.title.toLowerCase()}` : config.title}
          fields={[
            ...(patientId ? [] : [{
              name: 'patient_id', label: 'Paciente', type: 'select' as const, required: true,
              options: data.patients.filter((p) => !p.arquivado).map((p) => ({ value: p.id, label: String(p.nome) })),
            }]),
            ...config.fields,
          ]}
          initial={editing ?? { ...defaults, patient_id: selectedPatient || data.patients[0]?.id }}
          onClose={() => setFormOpen(false)}
          onSubmit={async (values) => {
            // O seletor de paciente usa ids; trocamos o rótulo visual via paciente escolhido.
            const saved = await save(kind as TableName, { ...values, patient_id: values.patient_id || selectedPatient || patientId });
            if (saved) toast('Registro salvo.');
            return Boolean(saved);
          }} />
      )}

      {/* Envio de documento do prontuário */}
      <DocumentUpload open={docOpen} onClose={() => setDocOpen(false)}
        patients={data.patients.filter((p) => !p.arquivado)}
        defaultPatient={selectedPatient}
        onUpload={(file, meta) => handleFile(file, null, meta)} />

      <Confirm open={Boolean(deleting)} title="Excluir registro?"
        text="Esta ação não pode ser desfeita. Deseja excluir este registro?"
        onClose={() => setDeleting(null)}
        onConfirm={async () => { if (deleting && await remove(kind as TableName, deleting.id)) toast('Registro excluído.'); }} />

      <AiPanel open={Boolean(aiFor)} onClose={() => setAiFor(null)}
        initialText={String(aiFor?.conteudo ?? aiFor?.descricao ?? '')}
        names={[patientName(aiFor?.patient_id),
          String(data.patients.find((p) => p.id === aiFor?.patient_id)?.responsavel ?? '')]}
        onSave={aiFor && kind === 'reports' ? async (summary) => { await save('reports', { id: aiFor.id, resumo_ia: summary }); } : undefined} />
    </div>
  );
}

function DocumentUpload({ open, onClose, patients, defaultPatient, onUpload }: {
  open: boolean; onClose: () => void; patients: ClinicalRecord[]; defaultPatient: string;
  onUpload: (file: File, meta: Record<string, unknown>) => Promise<boolean>;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [titulo, setTitulo] = useState('');
  const [especialidade, setEspecialidade] = useState('Psicologia Infantil');
  const [patientId, setPatientId] = useState(defaultPatient);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setPatientId(defaultPatient || String(patients[0]?.id ?? '')); }, [open, defaultPatient, patients]);

  return (
    <Modal open={open} title="Enviar documento" onClose={onClose}>
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault();
        if (!file) return;
        setBusy(true);
        const ok = await onUpload(file, { patient_id: patientId, titulo: titulo || file.name, especialidade });
        setBusy(false);
        if (ok) { setFile(null); setTitulo(''); onClose(); }
      }}>
        <div>
          <label className="label" htmlFor="doc-patient">Paciente</label>
          <select id="doc-patient" className="input" value={patientId} onChange={(e) => setPatientId(e.target.value)} required>
            {patients.map((p) => <option key={p.id} value={p.id}>{String(p.nome)}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="doc-title">Título</label>
          <input id="doc-title" className="input" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Laudo de avaliação" />
        </div>
        <div>
          <label className="label" htmlFor="doc-spec">Especialidade</label>
          <select id="doc-spec" className="input" value={especialidade} onChange={(e) => setEspecialidade(e.target.value)}>
            {['Psicologia Infantil', 'Fonoaudiologia', 'Terapia Ocupacional', 'Neuropediatria', 'Escola', 'Outros'].map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="doc-file">Arquivo</label>
          <input id="doc-file" className="input" type="file" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </div>
        <button className="btn-primary w-full" disabled={busy || !file}>{busy ? 'Enviando…' : 'Enviar com segurança'}</button>
      </form>
    </Modal>
  );
}

/** Anamnese estruturada com salvamento automático de rascunho no banco. */
export function AnamnesisPage({ patientId }: { patientId?: string }) {
  const { data, save, toast } = useStore();
  const demo = false;
  const [selected, setSelected] = useState(patientId ?? '');
  const [values, setValues] = useState<Record<string, string>>({});
  const [status, setStatus] = useState('');
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => { if (patientId) setSelected(patientId); }, [patientId]);
  const existing = data.anamneses.find((a) => a.patient_id === selected);

  useEffect(() => {
    setValues(Object.fromEntries(FIELDS.map((f) => [f.name, String(existing?.[f.name] ?? '')])));
    setStatus(existing ? 'Rascunho carregado.' : '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  const change = (name: string, value: string) => {
    const next = { ...values, [name]: value };
    setValues(next);
    if (!selected || demo) return;
    setStatus('Salvando rascunho…');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      const saved = await save('anamneses', { id: existing?.id, patient_id: selected, ...next });
      setStatus(saved ? `Rascunho salvo às ${new Date().toLocaleTimeString('pt-BR')}.` : 'Não foi possível salvar o rascunho.');
    }, 1200);
  };

  return (
    <div>
      <SectionTitle>Anamneses</SectionTitle>
      <select className="input mb-4" value={selected} onChange={(e) => setSelected(e.target.value)} aria-label="Paciente da anamnese">
        <option value="">Selecione o paciente…</option>
        {data.patients.filter((p) => !p.arquivado).map((p) => <option key={p.id} value={p.id}>{String(p.nome)}</option>)}
      </select>

      {!selected ? <Empty text="Selecione um paciente para ver ou preencher a anamnese." /> : (
        <div className="card space-y-4 p-5">
          <p className="text-sm font-semibold opacity-70">{demo ? 'Demonstração somente leitura.' : status || 'O rascunho é salvo automaticamente.'}</p>
          {FIELDS.map((f) => (
            <div key={f.name}>
              <label className="label" htmlFor={`an-${f.name}`}>{f.label}</label>
              <textarea id={`an-${f.name}`} className="input" rows={f.rows} value={values[f.name] ?? ''}
                readOnly={demo} onChange={(e) => change(f.name, e.target.value)} placeholder={f.placeholder} />
            </div>
          ))}
          {!demo && (
            <button className="btn-primary w-full" onClick={async () => {
              const saved = await save('anamneses', { id: existing?.id, patient_id: selected, ...values });
              if (saved) toast('Anamnese salva.');
            }}>Salvar anamnese</button>
          )}
        </div>
      )}
    </div>
  );
}

const FIELDS = [
  { name: 'queixa_principal', label: 'Queixa principal', rows: 3, placeholder: 'Motivo da procura pelo atendimento' },
  { name: 'historico_gestacional', label: 'Histórico gestacional e nascimento', rows: 3, placeholder: 'Gestação, parto, primeiros meses…' },
  { name: 'desenvolvimento', label: 'Desenvolvimento', rows: 4, placeholder: 'Marcos motores, linguagem, socialização…' },
  { name: 'saude', label: 'Saúde', rows: 3, placeholder: 'Doenças, medicações, acompanhamentos…' },
  { name: 'rotina', label: 'Rotina e hábitos', rows: 3, placeholder: 'Sono, alimentação, telas, brincadeiras…' },
  { name: 'escola_historico', label: 'Histórico escolar', rows: 3, placeholder: 'Escola, adaptação, aprendizagem…' },
  { name: 'observacoes', label: 'Observações', rows: 3, placeholder: 'Outras informações relevantes' },
];

/** Barra de formatação simples do editor de relatórios (referência visual). */
export function EditorHint() {
  return (
    <span className="inline-flex gap-2 opacity-60"><Heading2 size={16} /><Bold size={16} /><List size={16} /></span>
  );
}
