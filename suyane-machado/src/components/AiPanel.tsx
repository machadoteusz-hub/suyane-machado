import { useState } from 'react';
import { Copy, Save, Sparkles } from 'lucide-react';
import { Modal } from './ui';
import { useStore } from '../store';
import { anonymize } from '../lib/utils';

/**
 * Painel "Resumir com IA".
 * O texto é anonimizado no navegador e de novo no servidor;
 * a chave da Anthropic fica só na função serverless /api/summarize.
 */
export function AiPanel({ open, onClose, initialText, names, onSave }: {
  open: boolean;
  onClose: () => void;
  initialText: string;
  names: string[];
  onSave?: (summary: string) => Promise<void>;
}) {
  const { session, toast } = useStore();
  const demo = false;
  const [text, setText] = useState('');
  const [seed, setSeed] = useState('');
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);

  if (open && seed !== initialText) { setSeed(initialText); setText(initialText); setResult(''); }

  const summarize = async () => {
    if (!text.trim()) { toast('Cole ou escreva o texto do relatório primeiro.', 'erro'); return; }
    if (demo || !session) {
      toast('Na demonstração a IA fica desativada. Entre com sua conta para resumir.', 'erro');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ text: anonymize(text, names) }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error ?? 'Não foi possível gerar o resumo.');
      setResult(String(payload.summary ?? ''));
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Erro ao resumir.', 'erro');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} title="Resumir com IA ✨" onClose={onClose} wide>
      <p className="mb-3 rounded-2xl bg-rosa/60 p-3 text-sm font-semibold dark:bg-[#4a2c1a]">
        O resumo é um apoio e não substitui o julgamento clínico. Nomes e documentos são removidos antes do envio.
      </p>
      <label className="label" htmlFor="ai-text">Texto do relatório/evolução</label>
      <textarea id="ai-text" className="input" rows={7} value={text} onChange={(e) => setText(e.target.value)}
        placeholder="Cole aqui o texto que será resumido…" />
      <button className="btn-primary mt-3 w-full" onClick={summarize} disabled={busy}>
        <Sparkles size={18} /> {busy ? 'Resumindo…' : 'Gerar resumo'}
      </button>

      {result && (
        <div className="mt-4">
          <h3 className="mb-2 font-bold">Resumo gerado</h3>
          <div className="whitespace-pre-wrap rounded-3xl bg-white/80 p-4 font-medium leading-relaxed dark:bg-[#332016]">{result}</div>
          <div className="mt-3 flex gap-2">
            <button className="btn-ghost flex-1" onClick={async () => { await navigator.clipboard.writeText(result); toast('Resumo copiado.'); }}>
              <Copy size={17} /> Copiar
            </button>
            {onSave && (
              <button className="btn-primary flex-1" onClick={async () => { await onSave(result); toast('Resumo salvo no relatório.'); onClose(); }}>
                <Save size={17} /> Salvar no relatório
              </button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
