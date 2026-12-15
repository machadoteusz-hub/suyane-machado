import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen, CalendarDays, ChevronDown, ClipboardList, FileText, FolderOpen, Home, LogOut,
  Menu, Moon, NotebookPen, School, Sparkles, Sun, UserPlus, Users, Wallet, X,
} from 'lucide-react';
import { brand } from './config';
import { useStore } from './store';
import { Toasts } from './components/ui';
import { FloatingButton, type QuickOption } from './components/FloatingButton';
import { AiPanel } from './components/AiPanel';
import { AuthPage } from './pages/Auth';
import { PatientsPage } from './pages/Patients';
import { AnamnesisPage, RecordsPage } from './pages/Records';
import { AgendaPage, FinancePage } from './pages/AgendaFinance';
import { GuidePage, PrivacyPage } from './pages/Settings';
import { formatDate, greeting, todayISO } from './lib/utils';
import type { Route } from './types';

/** Tema claro/escuro: respeita o sistema na 1ª visita e salva a escolha. */
function useTheme() {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem('tema');
    return saved ? saved === 'escuro' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('tema', dark ? 'escuro' : 'claro');
  }, [dark]);
  return { dark, toggle: () => setDark((d) => !d) };
}

export default function App() {
  const { loading, profile, demo, data, signOut, patientName } = useStore();
  const { dark, toggle } = useTheme();
  const [route, setRoute] = useState<Route>('inicio');
  const [menuOpen, setMenuOpen] = useState(false);
  const [patientId, setPatientId] = useState('');
  const [newPatientSignal, setNewPatientSignal] = useState(0);
  const [aiOpen, setAiOpen] = useState(false);
  const [openSub, setOpenSub] = useState<string | null>('registros');

  const go = (r: Route) => { setRoute(r); setMenuOpen(false); window.scrollTo({ top: 0 }); };
  const openPatient = (id: string) => { setPatientId(id); go('pacientes'); };

  const quickOptions: QuickOption[] = [
    { route: 'inicio', label: 'Início', icon: <Home size={19} /> },
    { route: 'agenda', label: 'Agenda', icon: <CalendarDays size={19} /> },
    { route: 'pacientes', label: 'Pacientes', icon: <Users size={19} /> },
    { route: 'evolucoes', label: 'Evoluções', icon: <NotebookPen size={19} /> },
    { route: 'escolar', label: 'Registro Diário Escolar', icon: <School size={19} /> },
    { route: 'anamneses', label: 'Anamneses', icon: <ClipboardList size={19} /> },
    { route: 'relatorios', label: 'Relatórios', icon: <FileText size={19} /> },
    { route: 'prontuario', label: 'Prontuário', icon: <FolderOpen size={19} /> },
    { route: 'financeiro', label: 'Financeiro', icon: <Wallet size={19} /> },
    { route: 'ia', label: 'Resumir com IA', icon: <Sparkles size={19} /> },
    { route: 'tema', label: dark ? 'Tema claro' : 'Tema escuro', icon: dark ? <Sun size={19} /> : <Moon size={19} /> },
  ];

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl space-y-4 p-6" aria-label="Carregando">
        <div className="h-40 animate-pulse rounded-4xl bg-rosa/70" />
        <div className="grid grid-cols-2 gap-3">{[1, 2, 3, 4].map((i) => <div key={i} className="h-28 animate-pulse rounded-4xl bg-rosa/50" />)}</div>
        <Toasts />
      </main>
    );
  }

  // Rotas protegidas: sem login (ou demonstração), só a tela de acesso.
  if (!profile) return (<><AuthPage /><Toasts /></>);

  const menuItem = (r: Route, label: string, icon: React.ReactNode) => (
    <button key={r} onClick={() => go(r)}
      className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left font-bold transition ${route === r ? 'bg-[#9c5a2e] text-white shadow-lg shadow-terracota/30' : 'hover:bg-rosa/60 dark:hover:bg-[#4a2c1a]'}`}>
      {icon}{label}
    </button>
  );

  const submenu = (key: string, label: string, icon: React.ReactNode, children: React.ReactNode) => (
    <div key={key}>
      <button className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left font-bold transition hover:bg-rosa/60 dark:hover:bg-[#4a2c1a]"
        onClick={() => setOpenSub(openSub === key ? null : key)} aria-expanded={openSub === key}>
        {icon}<span className="flex-1">{label}</span>
        <ChevronDown size={18} className={`transition ${openSub === key ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {openSub === key && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden pl-4">
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  return (
    <div className="min-h-dvh">
      {/* Cabeçalho */}
      <header className="sticky top-0 z-40 border-b border-rosa/70 bg-nude/85 backdrop-blur dark:border-[#4a2c1a] dark:bg-[#241610]/90">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <button className="btn-ghost !px-3" aria-label="Abrir menu" onClick={() => setMenuOpen(true)}><Menu size={20} /></button>
          <img src={brand.symbol} alt="" className="h-9 w-auto rounded-xl bg-nude p-0.5" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-script text-2xl leading-none text-[#9c5a2e] dark:text-rosa">{brand.name}</p>
            <p className="truncate text-xs font-bold opacity-60">{brand.subtitle}</p>
          </div>
          <button className="btn-ghost !px-3" aria-label={dark ? 'Tema claro' : 'Tema escuro'} onClick={toggle}>
            {dark ? <Sun size={19} /> : <Moon size={19} />}
          </button>
        </div>
        {demo && (
          <p className="bg-[#9c5a2e] px-4 py-1.5 text-center text-xs font-bold text-white">
            Demonstração somente leitura — dados fictícios. Crie sua conta para cadastrar e editar.
          </p>
        )}
      </header>

      {/* Menu lateral (hambúrguer) */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div className="fixed inset-0 z-[64] bg-black/45 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)} />
            <motion.aside initial={{ x: '-105%' }} animate={{ x: 0 }} exit={{ x: '-105%' }} transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed inset-y-0 left-0 z-[65] flex w-[86%] max-w-xs flex-col overflow-y-auto bg-nude p-4 shadow-2xl dark:bg-[#2b1a10]" aria-label="Menu">
              <div className="relative rounded-4xl bg-white/70 p-4 text-center dark:bg-nude">
                <button className="absolute right-3 top-3 rounded-full bg-rosa/80 p-1.5 text-cacau" aria-label="Fechar menu" onClick={() => setMenuOpen(false)}><X size={17} /></button>
                <img src={brand.logo} alt={`${brand.name} — ${brand.subtitle}`} className="mx-auto w-52 max-w-full" />
                <p className="mt-1 text-xs font-bold text-[#7a4520]">{brand.tagline}</p>
              </div>

              <nav className="mt-4 flex-1 space-y-1">
                {menuItem('inicio', 'Início', <Home size={19} />)}
                {menuItem('agenda', 'Agenda', <CalendarDays size={19} />)}
                {menuItem('pacientes', 'Pacientes', <Users size={19} />)}
                {submenu('financeiro', 'Financeiro', <Wallet size={19} />, menuItem('financeiro', 'Pagamento da Equipe', <Wallet size={18} />))}
                {submenu('registros', 'Registros', <BookOpen size={19} />, <>
                  {menuItem('evolucoes', 'Evoluções', <NotebookPen size={18} />)}
                  {menuItem('escolar', 'Registro Diário Escolar', <School size={18} />)}
                  {menuItem('anamneses', 'Anamneses', <ClipboardList size={18} />)}
                  {menuItem('relatorios', 'Relatórios', <FileText size={18} />)}
                  {menuItem('prontuario', 'Prontuário', <FolderOpen size={18} />)}
                </>)}
                {menuItem('privacidade', 'Privacidade e LGPD', <ClipboardList size={19} />)}
                {menuItem('guia', 'Guia de implantação', <BookOpen size={19} />)}
              </nav>

              <footer className="mt-4 rounded-4xl bg-white/70 p-4 dark:bg-[#332016]">
                <p className="truncate font-bold">{profile.nome}</p>
                <p className="truncate text-sm font-semibold opacity-70">{profile.email ?? ''}</p>
                <span className="chip mt-2">Terapeuta</span>
                <div className="mt-3 flex gap-2">
                  <button className="btn-ghost flex-1" onClick={toggle}>{dark ? <Sun size={17} /> : <Moon size={17} />} {dark ? 'Claro' : 'Escuro'}</button>
                  <button className="btn-ghost flex-1 text-[#8f2f1d]" onClick={signOut}><LogOut size={17} /> Sair</button>
                </div>
              </footer>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Conteúdo */}
      <main className="mx-auto max-w-5xl px-4 pb-32 pt-5">
        <AnimatePresence mode="wait">
          <motion.div key={route} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
            {route === 'inicio' && (
              <HomePage
                onNewPatient={() => { setPatientId(''); setNewPatientSignal((n) => n + 1); go('pacientes'); }}
                onGo={go}
                onOpenPatient={openPatient}
              />
            )}
            {route === 'agenda' && <AgendaPage onOpenPatient={openPatient} />}
            {route === 'pacientes' && <PatientsPage initialPatientId={patientId} openNewSignal={newPatientSignal} />}
            {route === 'evolucoes' && <RecordsPage kind="evolutions" onOpenPatient={openPatient} />}
            {route === 'escolar' && <RecordsPage kind="school_logs" onOpenPatient={openPatient} />}
            {route === 'anamneses' && <AnamnesisPage />}
            {route === 'relatorios' && <RecordsPage kind="reports" onOpenPatient={openPatient} />}
            {route === 'prontuario' && <RecordsPage kind="documents" onOpenPatient={openPatient} />}
            {route === 'financeiro' && <FinancePage />}
            {route === 'privacidade' && <PrivacyPage />}
            {route === 'guia' && <GuidePage />}
          </motion.div>
        </AnimatePresence>
      </main>

      <FloatingButton options={quickOptions} onPick={(r) => {
        if (r === 'tema') toggle();
        else if (r === 'ia') setAiOpen(true);
        else go(r);
      }} />
      <AiPanel open={aiOpen} onClose={() => setAiOpen(false)} initialText=""
        names={data.patients.flatMap((p) => [String(p.nome ?? ''), String(p.responsavel ?? '')])} />
      <Toasts />
      <span className="sr-only">{patientName('')}</span>
    </div>
  );
}

function HomePage({ onNewPatient, onGo, onOpenPatient }: {
  onNewPatient: () => void;
  onGo: (r: Route) => void;
  onOpenPatient: (id: string) => void;
}) {
  const { profile, data, patientName } = useStore();
  const greet = greeting(profile?.nome ?? 'Suyane');
  const today = todayISO();
  const todays = data.appointments.filter((a) => a.data === today && a.status !== 'cancelado')
    .sort((a, b) => String(a.hora_inicio).localeCompare(String(b.hora_inicio)));
  const activePatients = data.patients.filter((p) => !p.arquivado).length;

  const recent = useMemo(() => [
    ...data.evolutions.map((r) => ({ id: `e-${r.id}`, label: 'Evolução', patient: r.patient_id, date: r.data, text: r.descricao })),
    ...data.reports.map((r) => ({ id: `r-${r.id}`, label: 'Relatório', patient: r.patient_id, date: r.data, text: r.titulo })),
    ...data.school_logs.map((r) => ({ id: `s-${r.id}`, label: 'Registro escolar', patient: r.patient_id, date: r.data, text: r.anotacoes })),
  ].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 5),
  [data.evolutions, data.reports, data.school_logs]);

  const actions: Array<{ label: string; icon: React.ReactNode; onClick: () => void }> = [
    { label: 'Novo paciente', icon: <UserPlus size={24} />, onClick: onNewPatient },
    { label: 'Nova evolução', icon: <NotebookPen size={24} />, onClick: () => onGo('evolucoes') },
    { label: 'Agenda de hoje', icon: <CalendarDays size={24} />, onClick: () => onGo('agenda') },
    { label: 'Relatórios', icon: <FileText size={24} />, onClick: () => onGo('relatorios') },
    { label: 'Anamneses', icon: <ClipboardList size={24} />, onClick: () => onGo('anamneses') },
  ];

  return (
    <div>
      {/* Saudação dinâmica */}
      <section className="relative overflow-hidden rounded-4xl bg-gradient-to-br from-[#9c5a2e] via-terracota to-coral p-6 text-white shadow-xl shadow-terracota/30">
        <img src={brand.symbol} alt="" aria-hidden className="pointer-events-none absolute -right-4 -top-6 w-44 opacity-25" />
        <p className="relative text-xs font-bold uppercase tracking-[0.18em] opacity-90">
          {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
        <h1 className="relative mt-1 text-3xl font-bold">{greet.text} {greet.emoji}</h1>
        <p className="relative mt-1 font-semibold opacity-95">Pronta para transformar o dia dos pequenos? O que vamos fazer hoje?</p>
        <div className="relative mt-4 flex flex-wrap gap-2">
          <span className="rounded-full bg-white/25 px-3 py-1 text-sm font-bold">{todays.length} atendimento(s) hoje</span>
          <span className="rounded-full bg-white/25 px-3 py-1 text-sm font-bold">{activePatients} paciente(s) ativos</span>
        </div>
      </section>

      {/* Ações rápidas com entrada escalonada */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {actions.map((a, i) => (
          <motion.button key={a.label} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
            whileTap={{ scale: 0.96 }} onClick={a.onClick}
            className="card flex flex-col items-start gap-3 p-5 text-left font-bold transition hover:-translate-y-0.5">
            <span className="rounded-2xl bg-gradient-to-br from-rosa to-areia p-2.5 text-[#7a4520]">{a.icon}</span>
            {a.label}
          </motion.button>
        ))}
      </div>

      {/* Resumo do dia */}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-3 font-bold">Atendimentos de hoje</h2>
          {todays.length === 0 ? <p className="font-semibold opacity-70">Nenhum atendimento para hoje.</p> : (
            <ul className="space-y-2">
              {todays.map((a) => (
                <li key={a.id}>
                  <button className="flex w-full items-center gap-3 rounded-2xl bg-nude p-3 text-left font-semibold dark:bg-[#2b1a10]"
                    onClick={() => a.patient_id && onOpenPatient(String(a.patient_id))}>
                    <span className="chip">{String(a.hora_inicio ?? '').slice(0, 5)}</span>
                    <span className="flex-1">{patientName(a.patient_id)}</span>
                    <span className="text-sm opacity-60">{String(a.tipo ?? '')}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <h2 className="mb-3 font-bold">Últimos registros</h2>
          {recent.length === 0 ? <p className="font-semibold opacity-70">Nenhum registro ainda.</p> : (
            <ul className="space-y-2">
              {recent.map((r) => (
                <li key={r.id} className="rounded-2xl bg-nude p-3 dark:bg-[#2b1a10]">
                  <p className="text-sm font-bold">{r.label} • {patientName(r.patient)} <span className="font-semibold opacity-60">({formatDate(r.date)})</span></p>
                  <p className="line-clamp-2 text-sm font-medium opacity-80">{String(r.text ?? '')}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
