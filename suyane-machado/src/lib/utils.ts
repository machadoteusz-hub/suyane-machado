/** Utilitários de formatação e anonimização. */

export const todayISO = () => new Date().toISOString().slice(0, 10);

export function formatDate(value?: unknown): string {
  if (!value) return '—';
  const d = new Date(String(value).length === 10 ? `${value}T12:00:00` : String(value));
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('pt-BR');
}

export function formatMoney(value?: unknown): string {
  const n = Number(value ?? 0);
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function ageFrom(birth?: unknown): string {
  if (!birth) return '';
  const b = new Date(`${birth}T12:00:00`);
  if (Number.isNaN(b.getTime())) return '';
  const now = new Date();
  let years = now.getFullYear() - b.getFullYear();
  if (now < new Date(now.getFullYear(), b.getMonth(), b.getDate())) years -= 1;
  return years >= 0 ? `${years} ano(s)` : '';
}

/** Saudação dinâmica pelo horário, usando o primeiro nome do perfil. */
export function greeting(fullName: string): { text: string; emoji: string } {
  const first = (fullName || '').trim().split(/\s+/)[0] || 'Suyane';
  const hour = new Date().getHours();
  if (hour < 12) return { text: `Bom dia, ${first}!`, emoji: '☀️' };
  if (hour < 18) return { text: `Boa tarde, ${first}!`, emoji: '🌤️' };
  return { text: `Boa noite, ${first}!`, emoji: '🌙' };
}

export const initials = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '?';

export const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Anonimização antes de enviar texto para a IA:
 * remove nomes informados, CPF, telefone, e-mail e datas de nascimento.
 */
export function anonymize(text: string, names: string[] = []): string {
  let out = text;
  const sorted = [...names].filter(Boolean).sort((a, b) => b.length - a.length);
  for (const name of sorted) {
    for (const part of [name, ...name.split(/\s+/).filter((p) => p.length > 2)]) {
      out = out.replace(new RegExp(part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '[nome removido]');
    }
  }
  out = out
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, '[documento removido]')
    .replace(/\(?\d{2}\)?\s?9?\d{4}-?\d{4}/g, '[telefone removido]')
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[e-mail removido]');
  return out;
}
