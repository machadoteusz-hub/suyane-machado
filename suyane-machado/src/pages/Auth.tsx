import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Settings2 } from 'lucide-react';
import { brand } from '../config';
import { supabase } from '../lib/supabase';
import { useStore } from '../store';
import { Modal } from '../components/ui';

type Mode = 'login' | 'cadastro' | 'recuperar';

/** Frase de boas-vindas surgindo letra a letra. */
function TypingWelcome() {
  const phrase = 'Seja bem-vinda de volta! 💙';
  const [count, setCount] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      setCount(phrase.length);
      return;
    }

    const timer = setInterval(() => {
      setCount((current) => {
        if (current >= phrase.length) {
          clearInterval(timer);
          return current;
        }
        return current + 1;
      });
    }, 55);

    return () => clearInterval(timer);
  }, []);

  return (
    <p
      className="min-h-7 text-center text-lg font-bold text-[#9c5a2e] dark:text-rosa"
      aria-label={phrase}
    >
      {phrase.slice(0, count)}
      <span className="animate-pulse">|</span>
    </p>
  );
}

export function AuthPage() {
  const { configured, toast } = useStore();
  const [mode, setMode] = useState<Mode>('login');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirma, setConfirma] = useState('');
  const [especialidade, setEspecialidade] = useState('Psicologia Infantil');
  const [aceite, setAceite] = useState(false);
  const [showSenha, setShowSenha] = useState(false);
  const [busy, setBusy] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const senhaOk = senha.length >= 8;
  const confirmaOk = confirma === senha && confirma.length > 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!supabase) {
      toast('Supabase ainda não configurado. Veja o guia no README.', 'erro');
      return;
    }

    setBusy(true);

    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password: senha,
        });

        if (error) throw error;
        toast('Bem-vinda de volta! 💙');
      } else if (mode === 'cadastro') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: senha,
          options: {
            data: { nome, especialidade },
            emailRedirectTo: window.location.origin,
          },
        });

        if (error) throw error;

        toast(
          data.session
            ? 'Conta criada. Seja bem-vinda!'
            : 'Conta criada! Confirme o e-mail para entrar.',
        );

        if (!data.session) setMode('login');
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin,
        });

        if (error) throw error;
        toast('Se o e-mail estiver cadastrado, enviamos o link de recuperação.');
        setMode('login');
      }
    } catch (err) {
      toast(
        err instanceof Error
          ? traduzErro(err.message)
          : 'Algo deu errado. Tente novamente.',
        'erro',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-10">
      <div
        aria-hidden
        className="blob absolute -left-24 -top-24 h-80 w-80 rounded-full bg-rosa/70 blur-3xl dark:bg-terracota/25"
      />
      <div
        aria-hidden
        className="blob-slow absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-coral/50 blur-3xl dark:bg-coral/20"
      />
      <div
        aria-hidden
        className="blob absolute right-10 top-16 h-40 w-40 rounded-full bg-areia/60 blur-2xl dark:bg-argila/25"
      />

      <motion.section
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', damping: 24 }}
        className="card relative w-full max-w-md p-6 sm:p-8"
      >
        <motion.img
          src={brand.logo}
          alt={`${brand.name} — ${brand.subtitle}`}
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="mx-auto w-64 max-w-full rounded-3xl bg-nude p-2 dark:bg-nude"
        />

        <div className="mt-3">
          {mode === 'login' ? (
            <TypingWelcome />
          ) : (
            <p className="min-h-7 text-center text-lg font-bold text-[#9c5a2e] dark:text-rosa">
              {mode === 'cadastro'
                ? 'Crie sua conta 🌈'
                : 'Recuperar senha 🔑'}
            </p>
          )}
        </div>

        {!configured && (
          <div className="mt-3 rounded-3xl border border-argila bg-rosa/50 p-4 text-sm font-semibold dark:bg-[#4a2c1a]">
            <p className="flex items-center gap-2 font-bold">
              <Settings2 size={17} />
              Configuração pendente
            </p>
            <p className="mt-1">
              O Supabase ainda não foi conectado. Configure as variáveis
              VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY para habilitar o acesso.
            </p>
          </div>
        )}

        <form onSubmit={submit} className="mt-5 space-y-4">
          {mode === 'cadastro' && (
            <>
              <div>
                <label className="label" htmlFor="nome">
                  Nome completo
                </label>
                <input
                  id="nome"
                  className="input"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                  autoComplete="name"
                />
              </div>

              <div>
                <label className="label" htmlFor="especialidade">
                  Profissão / especialidade
                </label>
                <input
                  id="especialidade"
                  className="input"
                  value={especialidade}
                  onChange={(e) => setEspecialidade(e.target.value)}
                  required
                />
              </div>
            </>
          )}

          <div>
            <label className="label" htmlFor="email">
              E-mail
            </label>
            <input
              id="email"
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
            {email && !emailOk && (
              <p className="mt-1 text-sm font-semibold text-[#8f2f1d]">
                Informe um e-mail válido.
              </p>
            )}
          </div>

          {mode !== 'recuperar' && (
            <div>
              <label className="label" htmlFor="senha">
                Senha
              </label>
              <div className="relative">
                <input
                  id="senha"
                  className="input pr-12"
                  type={showSenha ? 'text' : 'password'}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  required
                  autoComplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                />
                <button
                  type="button"
                  aria-label={showSenha ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60"
                  onClick={() => setShowSenha((current) => !current)}
                >
                  {showSenha ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              {mode === 'cadastro' && senha && !senhaOk && (
                <p className="mt-1 text-sm font-semibold text-[#8f2f1d]">
                  Use pelo menos 8 caracteres.
                </p>
              )}
            </div>
          )}

          {mode === 'cadastro' && (
            <>
              <div>
                <label className="label" htmlFor="confirma">
                  Confirmar senha
                </label>
                <input
                  id="confirma"
                  className="input"
                  type={showSenha ? 'text' : 'password'}
                  value={confirma}
                  onChange={(e) => setConfirma(e.target.value)}
                  required
                  autoComplete="new-password"
                />
                {confirma && !confirmaOk && (
                  <p className="mt-1 text-sm font-semibold text-[#8f2f1d]">
                    As senhas não conferem.
                  </p>
                )}
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-white/70 p-3 text-sm font-semibold dark:bg-[#332016]">
                <input
                  type="checkbox"
                  className="mt-0.5 h-5 w-5 accent-[#B9703D]"
                  checked={aceite}
                  onChange={(e) => setAceite(e.target.checked)}
                  required
                />
                <span>
                  Li e aceito os{' '}
                  <button
                    type="button"
                    className="underline"
                    onClick={(e) => {
                      e.preventDefault();
                      setPrivacyOpen(true);
                    }}
                  >
                    termos de privacidade (LGPD)
                  </button>{' '}
                  e o tratamento dos dados necessários ao acompanhamento
                  terapêutico.
                </span>
              </label>
            </>
          )}

          <button
            type="submit"
            className="btn-primary w-full"
            disabled={
              busy ||
              !configured ||
              (mode === 'cadastro' &&
                (!emailOk || !senhaOk || !confirmaOk || !aceite))
            }
          >
            {busy
              ? 'Aguarde…'
              : mode === 'login'
                ? 'Entrar'
                : mode === 'cadastro'
                  ? 'Criar conta'
                  : 'Enviar link de recuperação'}
          </button>
        </form>

        <div className="mt-4 flex flex-col items-center gap-2 text-sm font-bold">
          {mode === 'login' && (
            <>
              <button
                className="text-[#9c5a2e] underline-offset-2 hover:underline dark:text-rosa"
                onClick={() => setMode('recuperar')}
              >
                Esqueci minha senha
              </button>
              <span>
                Ainda não tem conta?{' '}
                <button
                  className="text-[#9c5a2e] underline-offset-2 hover:underline dark:text-rosa"
                  onClick={() => setMode('cadastro')}
                >
                  Criar conta
                </button>
              </span>
            </>
          )}

          {mode !== 'login' && (
            <button
              className="text-[#9c5a2e] underline-offset-2 hover:underline dark:text-rosa"
              onClick={() => setMode('login')}
            >
              Voltar para o login
            </button>
          )}
        </div>
      </motion.section>

      <Modal
        open={privacyOpen}
        title="Termos de privacidade (LGPD)"
        onClose={() => setPrivacyOpen(false)}
      >
        <div className="space-y-3 font-medium leading-relaxed">
          <p>
            Os dados cadastrados são usados somente para o acompanhamento
            terapêutico, com o mínimo necessário e consentimento do responsável
            pela criança.
          </p>
          <p>
            Os registros ficam protegidos por login e Row Level Security: cada
            terapeuta acessa apenas os próprios dados. Arquivos ficam em
            armazenamento privado.
          </p>
          <p>
            Você pode exportar e excluir os dados a qualquer momento na área de
            Privacidade da plataforma.
          </p>
        </div>
      </Modal>
    </main>
  );
}

function traduzErro(message: string): string {
  if (/invalid login credentials/i.test(message)) {
    return 'E-mail ou senha incorretos.';
  }
  if (/already registered/i.test(message)) {
    return 'Este e-mail já tem conta. Faça login.';
  }
  if (/password/i.test(message)) {
    return 'Senha inválida: use pelo menos 8 caracteres.';
  }
  if (/email/i.test(message)) {
    return 'Verifique o e-mail informado.';
  }
  return message;
}
