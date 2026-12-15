import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, X, XCircle } from 'lucide-react';
import { useStore } from '../store';

/** Toasts animados de sucesso/erro. */
export function Toasts() {
  const { toasts } = useStore();
  return (
    <div className="pointer-events-none fixed bottom-24 left-1/2 z-[90] flex w-[92%] max-w-md -translate-x-1/2 flex-col gap-2">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div key={t.id} initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }}
            className={`flex items-start gap-2 rounded-3xl px-4 py-3 font-semibold shadow-xl ${t.kind === 'ok' ? 'bg-[#9c5a2e] text-white' : 'bg-[#8f2f1d] text-white'}`}>
            {t.kind === 'ok' ? <CheckCircle2 className="mt-0.5 shrink-0" size={19} /> : <XCircle className="mt-0.5 shrink-0" size={19} />}
            <span className="text-sm">{t.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** Modal com animação de escala e fundo desfocado (tela cheia no celular). */
export function Modal({ open, title, onClose, children, wide }: {
  open: boolean; title: string; onClose: () => void; children: ReactNode; wide?: boolean;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/45 backdrop-blur-sm sm:items-center sm:p-4"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 40, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            className={`max-h-[94dvh] w-full overflow-y-auto rounded-t-4xl bg-nude p-5 shadow-2xl dark:bg-[#2b1a10] sm:rounded-4xl ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold">{title}</h2>
              <button onClick={onClose} aria-label="Fechar" className="rounded-full bg-rosa/70 p-2 dark:bg-[#4a2c1a]"><X size={18} /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export interface FieldDef {
  name: string;
  label: string;
  type?: 'text' | 'date' | 'time' | 'number' | 'textarea' | 'select' | 'checkbox' | 'tel' | 'email';
  options?: Array<string | { value: string; label: string }>;
  required?: boolean;
  rows?: number;
  placeholder?: string;
  step?: string;
}

/** Formulário genérico usado por pacientes, registros, agenda e financeiro. */
export function FormModal({ open, title, fields, initial, onClose, onSubmit, submitLabel = 'Salvar', children }: {
  open: boolean;
  title: string;
  fields: FieldDef[];
  initial?: Record<string, unknown>;
  onClose: () => void;
  onSubmit: (values: Record<string, unknown>) => Promise<boolean>;
  submitLabel?: string;
  children?: ReactNode;
}) {
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);
  const [seed, setSeed] = useState('');

  // Reinicia o formulário quando abre com outro registro.
  const key = `${title}-${String(initial?.id ?? 'novo')}-${open}`;
  if (open && seed !== key) { setSeed(key); setValues({ ...initial }); }

  const set = (name: string, v: unknown) => setValues((s) => ({ ...s, [name]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const out: Record<string, unknown> = { ...values };
    for (const f of fields) {
      if (f.type === 'number') out[f.name] = out[f.name] === '' || out[f.name] == null ? null : Number(out[f.name]);
      if (f.type === 'checkbox') out[f.name] = Boolean(out[f.name]);
      if (out[f.name] === '') out[f.name] = null;
    }
    const ok = await onSubmit(out);
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <Modal open={open} title={title} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {fields.map((f) => (
          <div key={f.name}>
            {f.type === 'checkbox' ? (
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-white/70 p-3 font-semibold dark:bg-[#332016]">
                <input type="checkbox" className="mt-1 h-5 w-5 accent-[#B9703D]" checked={Boolean(values[f.name])}
                  onChange={(e) => set(f.name, e.target.checked)} required={f.required} />
                <span className="text-sm">{f.label}</span>
              </label>
            ) : (
              <>
                <label className="label" htmlFor={`f-${f.name}`}>{f.label}{f.required ? ' *' : ''}</label>
                {f.type === 'textarea' ? (
                  <textarea id={`f-${f.name}`} className="input" rows={f.rows ?? 4} required={f.required} placeholder={f.placeholder}
                    value={String(values[f.name] ?? '')} onChange={(e) => set(f.name, e.target.value)} />
                ) : f.type === 'select' ? (
                  <select id={`f-${f.name}`} className="input" required={f.required}
                    value={String(values[f.name] ?? (typeof f.options?.[0] === 'object' ? f.options[0].value : f.options?.[0]) ?? '')} onChange={(e) => set(f.name, e.target.value)}>
                    {(f.options ?? []).map((o) => typeof o === 'object'
                      ? <option key={o.value} value={o.value}>{o.label}</option>
                      : <option key={o} value={o}>{o}</option>)}
                  </select>
                ) : (
                  <input id={`f-${f.name}`} className="input" type={f.type ?? 'text'} required={f.required} placeholder={f.placeholder}
                    step={f.step} value={String(values[f.name] ?? '')} onChange={(e) => set(f.name, e.target.value)} />
                )}
              </>
            )}
          </div>
        ))}
        {children}
        <div className="flex gap-2 pt-1">
          <button type="button" className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn-primary flex-1" disabled={saving}>{saving ? 'Salvando…' : submitLabel}</button>
        </div>
      </form>
    </Modal>
  );
}

export function Empty({ text, actionLabel, onAction }: { text: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <div className="card p-8 text-center">
      <p className="font-semibold opacity-80">{text}</p>
      {actionLabel && onAction && <button className="btn-primary mt-4" onClick={onAction}>{actionLabel}</button>}
    </div>
  );
}

export function Confirm({ open, title, text, onClose, onConfirm }: {
  open: boolean; title: string; text: string; onClose: () => void; onConfirm: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <p className="font-medium">{text}</p>
      <div className="mt-5 flex gap-2">
        <button className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="flex-1 rounded-full bg-[#8f2f1d] px-5 py-3 font-bold text-white disabled:opacity-60" disabled={busy}
          onClick={async () => { setBusy(true); await onConfirm(); setBusy(false); onClose(); }}>
          {busy ? 'Excluindo…' : 'Excluir'}
        </button>
      </div>
    </Modal>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-bold">{children}</h1>
      {action}
    </div>
  );
}
