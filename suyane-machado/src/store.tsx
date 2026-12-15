import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  supabase,
  supabaseConfigured,
} from './lib/supabase';
import {
  emptyCollections,
  type ClinicalRecord,
  type Collections,
  type Profile,
  type TableName,
} from './types';
import { STORAGE_BUCKET } from './config';

interface Toast {
  id: number;
  text: string;
  kind: 'ok' | 'erro';
}

interface Store {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  profile: Profile | null;
  data: Collections;
  toasts: Toast[];
  toast: (text: string, kind?: 'ok' | 'erro') => void;
  signOut: () => Promise<void>;
  reload: () => Promise<void>;
  /** Cria ou atualiza um registro e devolve o registro salvo. */
  save: (
    table: TableName,
    values: Record<string, unknown>,
  ) => Promise<ClinicalRecord | null>;
  remove: (table: TableName, id: string) => Promise<boolean>;
  uploadFile: (
    file: File,
    patientId?: string | null,
  ) => Promise<string | null>;
  signedUrl: (path: string) => Promise<string | null>;
  patientName: (id?: unknown) => string;
}

const Ctx = createContext<Store | null>(null);

export function useStore() {
  const ctx = useContext(Ctx);

  if (!ctx) {
    throw new Error('useStore deve ser usado dentro do StoreProvider.');
  }

  return ctx;
}

const TABLES: TableName[] = [
  'patients',
  'evolutions',
  'anamneses',
  'school_logs',
  'reports',
  'documents',
  'appointments',
  'team_payments',
];

const ORDER: Partial<Record<TableName, string>> = {
  patients: 'nome',
  evolutions: 'data',
  school_logs: 'data',
  reports: 'data',
  appointments: 'data',
  team_payments: 'data',
  documents: 'created_at',
  anamneses: 'created_at',
};

async function fetchCollections(): Promise<Collections> {
  const client = supabase;

  // Supabase pode ser null quando as variáveis de ambiente não estão configuradas.
  if (!client) {
    return emptyCollections();
  }

  const results = await Promise.all(
    TABLES.map(async (table) => {
      const { data: rows, error } = await client
        .from(table)
        .select('*')
        .order(ORDER[table] ?? 'created_at', {
          ascending: table === 'patients',
        });

      if (error) {
        throw error;
      }

      return [table, rows ?? []] as const;
    }),
  );

  return Object.fromEntries(results) as Collections;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(supabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [data, setData] = useState<Collections>(emptyCollections());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);

  const toast = useCallback(
    (text: string, kind: 'ok' | 'erro' = 'ok') => {
      const id = ++toastId.current;

      setToasts((current) => [...current, { id, text, kind }]);

      window.setTimeout(() => {
        setToasts((current) => current.filter((item) => item.id !== id));
      }, 4200);
    },
    [],
  );

  const loadProfile = useCallback(
    async (userId: string, email?: string) => {
      const client = supabase;

      if (!client) {
        setProfile(null);
        return;
      }

      const { data: row, error } = await client
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error) {
        throw error;
      }

      setProfile(
        row
          ? { ...row, email }
          : {
              id: userId,
              nome: email?.split('@')[0] ?? 'Terapeuta',
              especialidade: null,
              email,
            },
      );
    },
    [],
  );

  const reload = useCallback(async () => {
    if (!supabase || !session) {
      setData(emptyCollections());
      return;
    }

    const collections = await fetchCollections();
    setData(collections);
  }, [session]);

  useEffect(() => {
    const client = supabase;

    if (!client) {
      setLoading(false);
      return;
    }

    let active = true;

    const loadInitialSession = async () => {
      try {
        const {
          data: { session: currentSession },
          error,
        } = await client.auth.getSession();

        if (error) {
          throw error;
        }

        if (!active) return;

        setSession(currentSession);

        if (currentSession) {
          await loadProfile(
            currentSession.user.id,
            currentSession.user.email,
          );

          const collections = await fetchCollections();

          if (active) {
            setData(collections);
          }
        } else {
          setProfile(null);
          setData(emptyCollections());
        }
      } catch {
        if (active) {
          setProfile(null);
          setData(emptyCollections());
          toast('Não foi possível carregar os dados da conta.', 'erro');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadInitialSession();

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);

      if (!nextSession) {
        setProfile(null);
        setData(emptyCollections());
        setLoading(false);
        return;
      }

      // Executa as consultas depois que o callback de autenticação terminar.
      window.setTimeout(() => {
        void (async () => {
          try {
            await loadProfile(
              nextSession.user.id,
              nextSession.user.email,
            );

            const collections = await fetchCollections();

            if (active) {
              setData(collections);
            }
          } catch {
            if (active) {
              toast('Não foi possível carregar os dados da conta.', 'erro');
            }
          } finally {
            if (active) {
              setLoading(false);
            }
          }
        })();
      }, 0);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadProfile, toast]);

  const signOut = useCallback(async () => {
    const client = supabase;

    if (!client) {
      setSession(null);
      setProfile(null);
      setData(emptyCollections());
      return;
    }

    const { error } = await client.auth.signOut();

    if (error) {
      toast(`Não foi possível sair: ${error.message}`, 'erro');
    }
  }, [toast]);

  const save = useCallback(
    async (
      table: TableName,
      values: Record<string, unknown>,
    ): Promise<ClinicalRecord | null> => {
      const client = supabase;

      if (!client || !session) {
        toast('Sessão expirada. Entre novamente.', 'erro');
        return null;
      }

      const payload = {
        ...values,
        user_id: session.user.id,
      };

      const query = values.id
        ? client
            .from(table)
            .update(payload)
            .eq('id', String(values.id))
            .select()
            .single()
        : client.from(table).insert(payload).select().single();

      const { data: row, error } = await query;

      if (error) {
        toast(`Erro ao salvar: ${error.message}`, 'erro');
        return null;
      }

      await reload().catch(() => undefined);
      return row as ClinicalRecord;
    },
    [session, reload, toast],
  );

  const remove = useCallback(
    async (table: TableName, id: string): Promise<boolean> => {
      const client = supabase;

      if (!client || !session) {
        toast('Sessão expirada. Entre novamente.', 'erro');
        return false;
      }

      const { error } = await client
        .from(table)
        .delete()
        .eq('id', id);

      if (error) {
        toast(`Erro ao excluir: ${error.message}`, 'erro');
        return false;
      }

      await reload().catch(() => undefined);
      return true;
    },
    [session, reload, toast],
  );

  const uploadFile = useCallback(
    async (
      file: File,
      patientId?: string | null,
    ): Promise<string | null> => {
      const client = supabase;

      if (!client || !session) {
        toast('Sessão expirada. Entre novamente.', 'erro');
        return null;
      }

      const safeName = file.name.replace(/[^\w.\-]+/g, '_');
      const path = [
        session.user.id,
        patientId ?? 'geral',
        `${crypto.randomUUID()}-${safeName}`,
      ].join('/');

      const { error } = await client.storage
        .from(STORAGE_BUCKET)
        .upload(path, file, { upsert: false });

      if (error) {
        toast(`Erro no envio do arquivo: ${error.message}`, 'erro');
        return null;
      }

      return path;
    },
    [session, toast],
  );

  const signedUrl = useCallback(async (path: string) => {
    const client = supabase;

    if (!client || !path) {
      return null;
    }

    const { data: signed, error } = await client.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(path, 3600);

    if (error) {
      return null;
    }

    return signed.signedUrl;
  }, []);

  const patientName = useCallback(
    (id?: unknown) =>
      data.patients.find((patient) => patient.id === id)?.nome as
        | string
        | undefined ?? 'Paciente',
    [data.patients],
  );

  const value = useMemo<Store>(
    () => ({
      configured: supabaseConfigured,
      loading,
      session,
      profile,
      data,
      toasts,
      toast,
      signOut,
      reload,
      save,
      remove,
      uploadFile,
      signedUrl,
      patientName,
    }),
    [
      loading,
      session,
      profile,
      data,
      toasts,
      toast,
      signOut,
      reload,
      save,
      remove,
      uploadFile,
      signedUrl,
      patientName,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
