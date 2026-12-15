/**
 * Configuração única da marca.
 * Para trocar nome, logo ou paleta, altere apenas este arquivo
 * (e os arquivos em public/).
 */
export const brand = {
  name: 'Suyane Machado',
  subtitle: 'Psicóloga Infantil • CRP 19/005670',
  tagline: 'Reabilitação e Desenvolvimento Infantil',
  logo: '/logo-suyane.png',
  symbol: '/simbolo-suyane.png',
  colors: {
    nude: '#F7EBE7',
    terracota: '#B9703D',
    argila: '#CA936F',
    areia: '#CFAA90',
    rosa: '#E5C8B8',
    coral: '#CF8F72',
  },
} as const;

/** Bucket privado do Supabase Storage (criado pelo supabase/schema.sql). */
export const STORAGE_BUCKET = 'documentos';
