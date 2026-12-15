import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Pencil, Plus, RefreshCw, Search, Trash2, XCircle } from 'lucide-react';
import { Confirm, Empty, FormModal, SectionTitle } from '../components/ui';
import { useStore } from '../store';
import { formatDate, formatMoney, todayISO } from '../lib/utils';
import type { ClinicalRecord } from '../types';

const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};
const weekStart = (iso: string) => {
  const d = new Date(`${iso}T12:00:00`);
  return addDays(iso, -d.getDay());
};
const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function AgendaPage({ onOpenPatient }: { onOpenPatient: (id: string) => void }) {
  const { data, save, remove, reload, toast, patientName } = useStore();
  const [view, setView] = useState<'dia' | 'semana'>('dia');
  const [date, setDate] = useState(todayISO());
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ClinicalRecord | null>(null);
  const [deleting, setDeleting] = useState<ClinicalRecord | null>(null);

  const days = view === 'dia' ? [date] : Array.from({ length: 7 }, (_, i) => addDays(weekStart(date), i));
  const appointments = useMemo(() => data.appointments
    .filter((a) => days.includes(String(a.data)))
    .filter((a) => patientName(a.patient_id).toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => `${a.data}${a.hora_inicio}`.localeCompare(`${b.data}${b.hora_inicio}`)),
  [data.appointments, days.join(','), search, patientName]); // eslint-disable-line react-hooks/exhaustive-deps

  const step = view === 'dia' ? 1 : 7;

  return (
    <div>
      <SectionTitle action={<button className="btn-primary" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={18} /> Novo atendimento</button>}>
        Agenda
      </SectionTitle>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex rounded-full bg-white/70 p-1 dark:bg-[#332016]" role="tablist" aria-label="Visão da agenda">
          {(['dia', 'semana'] as const).map((v) => (
            <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)}
              className={`rounded-full px-4 py-2 font-bold capitalize ${view === v ? 'bg-[#9c5a2e] text-white' : ''}`}>{v}</button>
          ))}
        </div>
        <button className="btn-ghost" aria-label="Anterior" onClick={() => setDate(addDays(date, -step))}><ChevronLeft size={18} /></button>
        <input type="date" className="input w-auto" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Selecionar data" />
        <button className="btn-ghost" aria-label="Próximo" onClick={() => setDate(addDays(date, step))}><ChevronRight size={18} /></button>
        <button className="btn-ghost" onClick={() => setDate(todayISO())}>Hoje</button>
        <button className="btn-ghost" onClick={async () => { await reload(); toast('Agenda atualizada.'); }}><RefreshCw size={16} /> Atualizar</button>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 opacity-50" size={18} />
        <input className="input pl-11" placeholder="Buscar por paciente…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {appointments.length === 0 ? (
        <Empty text={view === 'dia' && date === todayISO() ? 'Nenhum atendimento para hoje.' : 'Nenhum atendimento neste período.'}
          actionLabel="Agendar atendimento" onAction={() => { setEditing(null); setFormOpen(true); }} />
      ) : (
        <div className="grid gap-4">
          {days.map((day) => {
            const list = appointments.filter((a) => a.data === day);
            if (view === 'semana' && list.length === 0) return null;
            return (
              <section key={day}>
                {view === 'semana' && (
                  <h2 className="mb-2 font-bold">{WEEKDAYS[new Date(`${day}T12:00:00`).getDay()]} • {formatDate(day)}</h2>
                )}
                <div className="grid gap-3">
                  {list.map((a, i) => (
                    <motion.article key={a.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                      className={`card flex flex-wrap items-center gap-4 p-5 ${a.status === 'cancelado' ? 'opacity-55' : ''}`}>
                      <div className="rounded-3xl bg-gradient-to-br from-argila to-coral px-4 py-3 text-center font-bold text-white">
                        {String(a.hora_inicio ?? '').slice(0, 5)}
                        <span className="block text-xs font-semibold opacity-90">até {String(a.hora_fim ?? '').slice(0, 5)}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <button className="font-bold hover:underline" onClick={() => a.patient_id && onOpenPatient(String(a.patient_id))}>
                          {patientName(a.patient_id)}
                        </button>
                        <p className="text-sm font-semibold opacity-70">{String(a.tipo ?? '')} • {formatDate(a.data)}</p>
                        {a.observacoes ? <p className="text-sm font-medium">{String(a.observacoes)}</p> : null}
                      </div>
                      <span className="chip">{String(a.status ?? 'agendado')}</span>
                      <div className="flex gap-2">
                        <button className="btn-ghost" aria-label="Editar" onClick={() => { setEditing(a); setFormOpen(true); }}><Pencil size={16} /></button>
                        {a.status !== 'cancelado' && (
                          <button className="btn-ghost" aria-label="Cancelar atendimento" onClick={async () => {
                            if (await save('appointments', { id: a.id, status: 'cancelado' })) toast('Atendimento cancelado.');
                          }}><XCircle size={16} /></button>
                        )}
                        <button className="btn-ghost text-[#8f2f1d]" aria-label="Excluir" onClick={() => setDeleting(a)}><Trash2 size={16} /></button>
                      </div>
                    </motion.article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <FormModal open={formOpen} title={editing ? 'Editar atendimento' : 'Novo atendimento'}
        fields={[
          { name: 'patient_id', label: 'Paciente', type: 'select', required: true,
            options: data.patients.filter((p) => !p.arquivado).map((p) => ({ value: p.id, label: String(p.nome) })) },
          { name: 'data', label: 'Data', type: 'date', required: true },
          { name: 'hora_inicio', label: 'Hora de início', type: 'time', required: true },
          { name: 'hora_fim', label: 'Hora de término', type: 'time', required: true },
          { name: 'tipo', label: 'Tipo', type: 'select', options: ['Sessão individual', 'Avaliação', 'Orientação aos pais', 'Atendimento escolar', 'Online'] },
          { name: 'status', label: 'Status', type: 'select', options: ['agendado', 'realizado', 'cancelado', 'falta'] },
          { name: 'observacoes', label: 'Observações', type: 'textarea', rows: 3 },
        ]}
        initial={editing ?? { data: date, hora_inicio: '09:00', hora_fim: '09:50', tipo: 'Sessão individual', status: 'agendado', patient_id: data.patients[0]?.id }}
        onClose={() => setFormOpen(false)}
        onSubmit={async (values) => {
          const saved = await save('appointments', values);
          if (saved) toast('Atendimento salvo.');
          return Boolean(saved);
        }} />

      <Confirm open={Boolean(deleting)} title="Excluir atendimento?" text="Esta ação não pode ser desfeita."
        onClose={() => setDeleting(null)}
        onConfirm={async () => { if (deleting && await remove('appointments', deleting.id)) toast('Atendimento excluído.'); }} />
    </div>
  );
}

export function FinancePage() {
  const { data, save, remove, toast } = useStore();
  const [month, setMonth] = useState(todayISO().slice(0, 7));
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ClinicalRecord | null>(null);
  const [deleting, setDeleting] = useState<ClinicalRecord | null>(null);

  const rows = data.team_payments
    .filter((p) => String(p.data ?? '').startsWith(month))
    .sort((a, b) => String(a.data).localeCompare(String(b.data)));
  const total = rows.reduce((sum, p) => sum + Number(p.valor ?? 0), 0);
  const paid = rows.filter((p) => p.status === 'pago').reduce((sum, p) => sum + Number(p.valor ?? 0), 0);

  return (
    <div>
      <SectionTitle action={<button className="btn-primary" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={18} /> Novo pagamento</button>}>
        Pagamento da Equipe
      </SectionTitle>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input type="month" className="input w-auto" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Mês" />
        <span className="chip">Total do mês: {formatMoney(total)}</span>
        <span className="chip">Pago: {formatMoney(paid)}</span>
        <span className="chip">Pendente: {formatMoney(total - paid)}</span>
      </div>

      {rows.length === 0 ? <Empty text="Nenhum pagamento neste mês." /> : (
        <div className="grid gap-3">
          {rows.map((p, i) => (
            <motion.article key={p.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              className="card flex flex-wrap items-center gap-4 p-5">
              <div className="min-w-0 flex-1">
                <p className="font-bold">{String(p.profissional)}</p>
                <p className="text-sm font-semibold opacity-70">{String(p.funcao ?? '')} • {formatDate(p.data)}</p>
                {p.observacoes ? <p className="text-sm font-medium">{String(p.observacoes)}</p> : null}
              </div>
              <p className="text-lg font-bold text-[#9c5a2e] dark:text-rosa">{formatMoney(p.valor)}</p>
              <button className="chip" title="Alternar status" onClick={async () => {
                if (await save('team_payments', { id: p.id, status: p.status === 'pago' ? 'pendente' : 'pago' })) toast('Status atualizado.');
              }}>{String(p.status)}</button>
              <div className="flex gap-2">
                <button className="btn-ghost" aria-label="Editar" onClick={() => { setEditing(p); setFormOpen(true); }}><Pencil size={16} /></button>
                <button className="btn-ghost text-[#8f2f1d]" aria-label="Excluir" onClick={() => setDeleting(p)}><Trash2 size={16} /></button>
              </div>
            </motion.article>
          ))}
        </div>
      )}

      <FormModal open={formOpen} title={editing ? 'Editar pagamento' : 'Novo pagamento'}
        fields={[
          { name: 'profissional', label: 'Profissional', required: true },
          { name: 'funcao', label: 'Função' },
          { name: 'valor', label: 'Valor (R$)', type: 'number', step: '0.01', required: true },
          { name: 'data', label: 'Data', type: 'date', required: true },
          { name: 'status', label: 'Status', type: 'select', options: ['pendente', 'pago'] },
          { name: 'observacoes', label: 'Observações', type: 'textarea', rows: 2 },
        ]}
        initial={editing ?? { data: todayISO(), status: 'pendente' }}
        onClose={() => setFormOpen(false)}
        onSubmit={async (values) => {
          const saved = await save('team_payments', values);
          if (saved) toast('Pagamento salvo.');
          return Boolean(saved);
        }} />

      <Confirm open={Boolean(deleting)} title="Excluir pagamento?" text="Esta ação não pode ser desfeita."
        onClose={() => setDeleting(null)}
        onConfirm={async () => { if (deleting && await remove('team_payments', deleting.id)) toast('Pagamento excluído.'); }} />
    </div>
  );
}
