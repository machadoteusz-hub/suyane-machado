/**
 * Função serverless (Vercel) do "Resumir com IA".
 *
 * Segurança:
 * - Exige login: valida o token do Supabase Auth enviado pelo front-end.
 * - A chave da Anthropic fica SOMENTE em variável de ambiente do servidor.
 * - O texto é anonimizado de novo aqui (defesa em profundidade).
 * - Limite diário por usuária registrado em public.ai_usage.
 */
import { createClient } from '@supabase/supabase-js';

interface Req {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}
interface Res {
  status: (code: number) => Res;
  json: (payload: unknown) => void;
}

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-3-5-haiku-20241022';
const DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT || 20);

/** Remove documentos, telefones e e-mails que tenham escapado do front-end. */
function anonymize(text: string): string {
  return text
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, '[documento removido]')
    .replace(/\(?\d{2}\)?\s?9?\d{4}-?\d{4}/g, '[telefone removido]')
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[e-mail removido]');
}

export default async function handler(req: Req, res: Res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' });

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  if (!supabaseUrl || !anonKey || !anthropicKey) {
    return res.status(500).json({ error: 'Resumo com IA ainda não configurado no servidor.' });
  }

  // 1) Autenticação: token do Supabase Auth.
  const authHeader = String(req.headers.authorization || '');
  const token = authHeader.replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Faça login para usar o resumo com IA.' });

  const supabase = createClient(supabaseUrl, anonKey);
  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData.user) return res.status(401).json({ error: 'Sessão inválida. Entre novamente.' });
  const userId = userData.user.id;

  // 2) Limite diário por usuária (controle de custo).
  const admin = serviceKey ? createClient(supabaseUrl, serviceKey) : null;
  if (admin) {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const { count } = await admin
      .from('ai_usage')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('created_at', startOfDay.toISOString());
    if ((count ?? 0) >= DAILY_LIMIT) {
      return res.status(429).json({ error: `Limite diário de ${DAILY_LIMIT} resumos atingido. Tente amanhã.` });
    }
  }

  // 3) Texto anonimizado (limite de tamanho para controlar custo).
  const body = (typeof req.body === 'string' ? safeParse(req.body) : req.body) as { text?: string } | null;
  const rawText = String(body?.text ?? '').slice(0, 12000);
  if (!rawText.trim()) return res.status(400).json({ error: 'Envie o texto do relatório para resumir.' });
  const text = anonymize(rawText);

  // 4) Chamada à API da Anthropic (modelo pequeno, baixo custo).
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': anthropicKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 900,
      system:
        'Você é um assistente de apoio a uma psicóloga infantil. Responda sempre em português brasileiro, ' +
        'de forma clara e acolhedora, sem inventar informações que não estejam no texto. ' +
        'O texto já foi anonimizado; não tente identificar a criança.',
      messages: [{
        role: 'user',
        content:
          'Resuma o relatório/evolução abaixo exatamente neste formato:\n\n' +
          '**Resumo curto**\n(3 a 5 frases)\n\n' +
          '**Pontos de atenção**\n- (itens)\n\n' +
          '**Sugestões de próximos passos**\n- (itens)\n\n' +
          `Texto:\n${text}`,
      }],
    }),
  });

  if (!response.ok) {
    return res.status(502).json({ error: 'A IA não respondeu agora. Tente novamente em instantes.' });
  }
  const payload = (await response.json()) as { content?: Array<{ type: string; text?: string }> };
  const summary = (payload.content ?? []).filter((c) => c.type === 'text').map((c) => c.text ?? '').join('\n').trim();
  if (!summary) return res.status(502).json({ error: 'A IA devolveu um resumo vazio. Tente novamente.' });

  // 5) Registra o uso (sem guardar o texto).
  if (admin) await admin.from('ai_usage').insert({ user_id: userId, modelo: MODEL });

  return res.status(200).json({ summary });
}

function safeParse(value: string): unknown {
  try { return JSON.parse(value); } catch { return null; }
}
