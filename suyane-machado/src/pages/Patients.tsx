import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Archive, ArrowLeft, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Confirm, Empty, FormModal, SectionTitle, type FieldDef } from '../components/ui';
import { AnamnesisPage, RecordsPage } from './Records';
import { useStore } from '../store';
import { ageFrom, formatDate, initials } from '../lib/utils';
import type { ClinicalRecord } from '../types';

const FIELDS: FieldDef[] = [
  { name: 'nome', label: 'Nome completo da criança', required: true },
  { name: 'data_nascimento', label: 'Data de nascimento', type: 'date' },
  { name: 'responsavel', label: 'Responsável', required: true },
  { name: 'telefone_responsavel', label: 'Telefone do responsável', type: 'tel', placeholder: '(79) 99999-9999' },
  { name: 'diagnostico', label: 'Diagnóstico / hipótese diagnóstica' },
  { name: 'escola', label: 'Escola' },
  { name: 'observacoes', label: 'Observações', type: 'textarea', rows: 3 },
  { name: 'consentimento_lgpd', label: 'O responsável autorizou o tratamento dos dados da criança para fins terapêuticos (consentimento LGPD).', type: 'checkbox', required: true },
];

const TABS = ['Dados', 'Evoluções', 'Anamnese', 'Registro Escolar', 'Relatórios', 'Documentos'] as const;

export function PatientsPage({ initialPatientId, openNewSignal }: { initialPatientId?: string; openNewSignal?: number }) {
  const { data, save, remove, toast, uploadFile, signedUrl } = useStore();
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [selectedId, setSelectedId] = useState(initialPatientId ?? '');
  const [tab, setTab] = useState<(typeof TABS)[number]>('Dados');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ClinicalRecord | null>(null);
  const [deleting, setDeleting] = useState<ClinicalRecord | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});

  useEffect(() => { if (initialPatientId) setSelectedId(initialPatientId); }, [initialPatientId]);
  useEffect(() => { if (openNewSignal) { setEditing(null); setFormOpen(true); } }, [openNewSignal]);

  // URLs assinadas temporárias das fotos (bucket privado).
  useEffect(() => {
    let alive = true;
    Promise.all(data.patients.filter((p) => p.foto_path).map(async (p) => [p.id, await signedUrl(String(p.foto_path))] as const))
      .then((pairs) => { if (alive) setPhotoUrls(Object.fromEntries(pairs.filter((pair): pair is [string, string] => Boolean(pair[1])))); });
    return () => { alive = false; };
  }, [data.patients, signedUrl]);

  const patients = useMemo(() => data.patients.filter((p) => {
    if (!showArchived && p.arquivado) return false;
    const hay = `${p.nome} ${p.responsavel} ${p.diagnostico}`.toLowerCase();
    return hay.includes(search.toLowerCase());
  }), [data.patients, search, showArchived]);

  const selected = data.patients.find((p) => p.id === selectedId);

  const submitPatient = async (values: Record<string, unknown>) => {
    const saved = await save('patients', values);
    if (!saved) return false;
    if (photo) {
      const path = await uploadFile(photo, saved.id);
      if (path) await save('patients', { id: saved.id, foto_path: path });
      setPhoto(null);
    }
    toast(editing ? 'Paciente atualizado.' : 'Paciente cadastrado.');
    setSelectedId(saved.id);
    return true;
  };

  if (selected) {
    return (
      <div>
        <button className="btn-ghost mb-4" onClick={() => setSelectedId('')}><ArrowLeft size={17} /> Pacientes</button>
        <div className="card mb-4 flex flex-wrap items-center gap-4 p-5">
          {photoUrls[selected.id]
            ? <img src={photoUrls[selected.id]} alt="" className="h-16 w-16 rounded-full object-cover" />
            : <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-argila to-coral text-xl font-bold text-white">{initials(String(selected.nome))}</div>}
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold">{String(selected.nome)}</h1>
            <p className="font-semibold opacity-70">{ageFrom(selected.data_nascimento)} {selected.diagnostico ? `• ${String(selected.diagnostico)}` : ''}</p>
          </div>
          {selected.arquivado ? <span className="chip">Arquivado</span> : null}
        </div>

        <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Abas do paciente">
          {TABS.map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={`whitespace-nowrap rounded-full px-4 py-2.5 font-bold transition ${tab === t ? 'bg-[#9c5a2e] text-white' : 'bg-white/70 dark:bg-[#332016]'}`}>
              {t}
            </button>
          ))}
        </div>

        {tab === 'Dados' && (
          <div className="card p-5">
            <dl className="grid gap-3 sm:grid-cols-2">
              {[
                ['Data de nascimento', formatDate(selected.data_nascimento)],
                ['Responsável', String(selected.responsavel ?? '—')],
                ['Telefone do responsável', String(selected.telefone_responsavel ?? '—')],
                ['Diagnóstico / hipótese', String(selected.diagnostico ?? '—')],
                ['Escola', String(selected.escola ?? '—')],
                ['Consentimento LGPD', selected.consentimento_lgpd ? 'Registrado' : 'Pendente'],
              ].map(([k, v]) => (
                <div key={k} className="rounded-2xl bg-nude p-3 dark:bg-[#2b1a10]">
                  <dt className="text-xs font-bold uppercase tracking-wide opacity-60">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
            {selected.observacoes ? <p className="mt-4 whitespace-pre-wrap font-medium">{String(selected.observacoes)}</p> : null}
            <div className="mt-5 flex flex-wrap gap-2">
              <button className="btn-ghost" onClick={() => { setEditing(selected); setFormOpen(true); }}><Pencil size={16} /> Editar</button>
              <button className="btn-ghost" onClick={async () => {
                if (await save('patients', { id: selected.id, arquivado: !selected.arquivado }))
                  toast(selected.arquivado ? 'Paciente reativado.' : 'Paciente arquivado.');
              }}><Archive size={16} /> {selected.arquivado ? 'Reativar' : 'Arquivar'}</button>
              <button className="btn-ghost text-[#8f2f1d]" onClick={() => setDeleting(selected)}><Trash2 size={16} /> Excluir</button>
            </div>
          </div>
        )}
        {tab === 'Evoluções' && <RecordsPage kind="evolutions" patientId={selected.id} />}
        {tab === 'Anamnese' && <AnamnesisPage patientId={selected.id} />}
        {tab === 'Registro Escolar' && <RecordsPage kind="school_logs" patientId={selected.id} />}
        {tab === 'Relatórios' && <RecordsPage kind="reports" patientId={selected.id} />}
        {tab === 'Documentos' && <RecordsPage kind="documents" patientId={selected.id} />}

        <PatientForm open={formOpen} editing={editing} onClose={() => setFormOpen(false)}
          onSubmit={submitPatient} photo={photo} setPhoto={setPhoto} />
        <Confirm open={Boolean(deleting)} title="Excluir paciente?"
          text="Todos os registros deste paciente também serão excluídos. Esta ação não pode ser desfeita."
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            if (deleting && await remove('patients', deleting.id)) { toast('Paciente excluído.'); setSelectedId(''); }
          }} />
      </div>
    );
  }

  return (
    <div>
      <SectionTitle action={<button className="btn-primary" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={18} /> Novo paciente</button>}>
        Pacientes <span className="chip align-middle">{patients.length}</span>
      </SectionTitle>

      <div className="relative mb-3">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 opacity-50" size={18} />
        <input className="input pl-11" placeholder="Buscar por nome, responsável ou diagnóstico…"
          value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <label className="mb-4 flex cursor-pointer items-center gap-2 font-semibold">
        <input type="checkbox" className="h-5 w-5 accent-[#B9703D]" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
        Mostrar arquivados
      </label>

      {patients.length === 0 ? (
        <Empty text="Nenhum paciente encontrado." actionLabel="Cadastrar primeiro paciente" onAction={() => { setEditing(null); setFormOpen(true); }} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {patients.map((p, i) => (
            <motion.button key={p.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              className="card flex items-center gap-4 p-5 text-left transition hover:-translate-y-0.5"
              onClick={() => { setSelectedId(p.id); setTab('Dados'); }}>
              {photoUrls[p.id]
                ? <img src={photoUrls[p.id]} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover" />
                : <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-argila to-coral text-lg font-bold text-white">{initials(String(p.nome))}</span>}
              <span className="min-w-0">
                <span className="block truncate font-bold">{String(p.nome)}</span>
                <span className="block truncate text-sm font-semibold opacity-70">{ageFrom(p.data_nascimento)} • Resp.: {String(p.responsavel ?? '—')}</span>
                {p.diagnostico ? <span className="chip mt-1">{String(p.diagnostico)}</span> : null}
                {p.arquivado ? <span className="chip mt-1">Arquivado</span> : null}
              </span>
            </motion.button>
          ))}
        </div>
      )}

      <PatientForm open={formOpen} editing={editing} onClose={() => setFormOpen(false)}
        onSubmit={submitPatient} photo={photo} setPhoto={setPhoto} />
    </div>
  );
}

function PatientForm({ open, editing, onClose, onSubmit, photo, setPhoto }: {
  open: boolean; editing: ClinicalRecord | null; onClose: () => void;
  onSubmit: (v: Record<string, unknown>) => Promise<boolean>;
  photo: File | null; setPhoto: (f: File | null) => void;
}) {
  return (
    <FormModal open={open} title={editing ? 'Editar paciente' : 'Novo paciente'} fields={FIELDS}
      initial={editing ?? { consentimento_lgpd: false }} onClose={onClose} onSubmit={onSubmit}>
      <div>
        <label className="label" htmlFor="patient-photo">Foto opcional do paciente</label>
        <input id="patient-photo" className="input" type="file" accept="image/*"
          onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
        {photo ? <p className="mt-1 text-sm font-semibold opacity-70">{photo.name} (enviada ao salvar)</p> : null}
      </div>
    </FormModal>
  );
}
