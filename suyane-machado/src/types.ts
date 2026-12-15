/** Tipos das tabelas do Supabase (ver supabase/schema.sql). */

export interface Profile {
  id: string;
  nome: string;
  especialidade: string | null;
  email?: string | null;
  created_at?: string;
}

/** Registro genérico das tabelas clínicas (campos variam por tabela). */
export interface ClinicalRecord {
  id: string;
  user_id?: string;
  patient_id?: string | null;
  created_at?: string;
  updated_at?: string;
  [key: string]: unknown;
}

export type TableName =
  | 'patients'
  | 'evolutions'
  | 'anamneses'
  | 'school_logs'
  | 'reports'
  | 'documents'
  | 'appointments'
  | 'team_payments';

export type Collections = Record<TableName, ClinicalRecord[]>;

export const emptyCollections = (): Collections => ({
  patients: [],
  evolutions: [],
  anamneses: [],
  school_logs: [],
  reports: [],
  documents: [],
  appointments: [],
  team_payments: [],
});

export type Route =
  | 'inicio'
  | 'agenda'
  | 'pacientes'
  | 'evolucoes'
  | 'escolar'
  | 'anamneses'
  | 'relatorios'
  | 'prontuario'
  | 'financeiro'
  | 'privacidade'
  | 'guia';
