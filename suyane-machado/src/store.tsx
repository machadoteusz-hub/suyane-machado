import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, supabaseConfigured } from './lib/supabase';
import { demoCollections, demoProfile } from './lib/demoData';
import { emptyCollections, type ClinicalRecord, type Collections, type Profile, type TableName } from './types';
import { STORAGE_BUCKET } from './config';

interface Toast { id: number; text: string; kind: 'ok' | 'erro' }

interface Store {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  profile: Profile | null;
  demo: boolean;
  data: Collections;
  toasts: Toast[];
  toast: (text: string, kind?: 'ok' | 'erro') => void;
  enterDemo: () => void;
  signOut: () => Promise<void>;
  reload: () => Promise<void>;
  /** Cria (sem id) ou atualiza (com id) um registro. Retorna o registro salvo ou null. */
  save: (table: TableName, values: Record<string, unknown>) => Promise<ClinicalRecord | null>;
  remove: (table: TableName, id: string) => Promise<boolean>;
  uploadFile: (file: File, patientId?: string | null) => Promise<string | null>;
  signedUrl: (path: string) => Promise<string | null>;
  patientName: (id?: unknown) => string;
}

const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useStore fora do provedor');
  return ctx;
};

const TABLES: TableName[] = ['patients', 'evolutions', 'anamneses', 'school_logs', 'reports', 'documents', 'appointments', 'team_payments'];
const ORDER: Partial<Record<TableName, string>> = {
  patients: 'nome', evolutions: 'data', school_logs: 'data', reports: 'data',
  appointments: 'data', team_payments: 'data', documents: 'created_at', anamneses: 'created_at',
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(supabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [demo, setDemo] = useState(false);
  const [data, setData] = useState<Collections>(emptyCollections());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);

  const toast = useCallback((text: string, kind: 'ok' | 'erro' = 'ok') => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const reload = useCallback(async () => {
    const client = supabase;
    if (!client || demo) return;
    const results = await Promise.all(
      TABLES.map(async (table) => {
        const { data: rows, error } = await client.from(table).select('*').order(ORDER[table] ?? 'created_at', { ascending: table === 'patients' });
        if (error) throw error;
        return [table, rows ?? []] as const;
      })
    );
    setData(Object.fromEntries(results) as Collections);
  }, [demo]);

  const loadProfile = useCallback(async (userId: string, email?: string) => {
    if (!supabase) return;
    const { data: row } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    setProfile(row ? { ...row, email } : { id: userId, nome: email?.split('@')[0] ?? 'Terapeuta', especialidade: null, email });
  }, []);

  // Sessão persistente do Supabase Auth.
  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(async ({ data: { session: s } }) => {
      setSession(s);
      if (s) { await loadProfile(s.user.id, s.user.email); await reload().catch(() => toast('Não foi possível carregar os dados.', 'erro')); }
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, s) => {
      setSession(s);
      if (s) { setDemo(false); await loadProfile(s.user.id, s.user.email); await reload().catch(() => undefined); }
      else { setProfile(null); setData(emptyCollections()); }
      setLoading(false);
    });
    return () => sub.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enterDemo = useCallback(() => {
    setDemo(true);
    setProfile(demoProfile);
    setData(demoCollections());
  }, []);

  const signOut = useCallback(async () => {
    if (demo) { setDemo(false); setProfile(null); setData(emptyCollections()); return; }
    await supabase?.auth.signOut();
  }, [demo]);

  const save = useCallback(async (table: TableName, values: Record<string, unknown>) => {
    if (demo) { toast('Demonstração somente leitura (dados fictícios). Crie sua conta para cadastrar e editar.', 'erro'); return null; }
    if (!supabase || !session) { toast('Sessão expirada. Entre novamente.', 'erro'); return null; }
    const payload = { ...values, user_id: session.user.id };
    const query = values.id
      ? supabase.from(table).update(payload).eq('id', String(values.id)).select().single()
      : supabase.from(table).insert(payload).select().single();
    const { data: row, error } = await query;
    if (error) { toast(`Erro ao salvar: ${error.message}`, 'erro'); return null; }
    await reload().catch(() => undefined);
    return row as ClinicalRecord;
  }, [demo, session, reload, toast]);

  const remove = useCallback(async (table: TableName, id: string) => {
    if (demo) { toast('Demonstração somente leitura (dados fictícios).', 'erro'); return false; }
    if (!supabase) return false;
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) { toast(`Erro ao excluir: ${error.message}`, 'erro'); return false; }
    await reload().catch(() => undefined);
    return true;
  }, [demo, reload, toast]);

  const uploadFile = useCallback(async (file: File, patientId?: string | null) => {
    if (demo) { toast('Demonstração somente leitura: upload desativado.', 'erro'); return null; }
    if (!supabase || !session) return null;
    const safe = file.name.replace(/[^\w.\-]+/g, '_');
    const path = `${session.user.id}/${patientId ?? 'geral'}/${crypto.randomUUID()}-${safe}`;
    const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, file, { upsert: false });
    if (error) { toast(`Erro no upload: ${error.message}`, 'erro'); return null; }
    return path;
  }, [demo, session, toast]);

  const signedUrl = useCallback(async (path: string) => {
    if (!supabase || !path) return null;
    const { data: signed } = await supabase.storage.from(STORAGE_BUCKET).createSignedUrl(path, 3600);
    return signed?.signedUrl ?? null;
  }, []);

  const patientName = useCallback(
    (id?: unknown) => data.patients.find((p) => p.id === id)?.nome as string ?? 'Paciente',
    [data.patients]
  );

  const value = useMemo<Store>(() => ({
    configured: supabaseConfigured, loading, session, profile, demo, data, toasts, toast,
    enterDemo, signOut, reload, save, remove, uploadFile, signedUrl, patientName,
  }), [loading, session, profile, demo, data, toasts, toast, enterDemo, signOut, reload, save, remove, uploadFile, signedUrl, patientName]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
