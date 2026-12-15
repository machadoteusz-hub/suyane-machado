import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { brand } from '../config';
import type { Route } from '../types';

export interface QuickOption { route: Route | 'tema' | 'ia'; label: string; icon: React.ReactNode }

/**
 * Botão flutuante arrastável (toque e mouse).
 * Arrastar não abre o pop-up; ao soltar, encaixa na borda mais próxima.
 * Só a posição é salva no navegador (nenhum dado clínico).
 */
export function FloatingButton({ options, onPick }: {
  options: QuickOption[];
  onPick: (route: Route | 'tema' | 'ia') => void;
}) {
  const size = 64;
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('fab-pos') ?? 'null');
      if (saved && typeof saved.x === 'number') return saved;
    } catch { /* posição padrão */ }
    return { x: window.innerWidth - size - 18, y: window.innerHeight - size - 96 };
  });
  const [open, setOpen] = useState(false);
  const drag = useRef<{ dx: number; dy: number; moved: boolean } | null>(null);

  const clamp = (x: number, y: number) => ({
    x: Math.min(Math.max(8, x), window.innerWidth - size - 8),
    y: Math.min(Math.max(8, y), window.innerHeight - size - 8),
  });

  useEffect(() => {
    const onResize = () => setPos((p) => clamp(p.x, p.y));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const next = clamp(e.clientX - drag.current.dx, e.clientY - drag.current.dy);
    if (Math.abs(next.x - pos.x) + Math.abs(next.y - pos.y) > 6) drag.current.moved = true;
    if (drag.current.moved) { setOpen(false); setPos(next); }
  };
  const onPointerUp = () => {
    if (!drag.current) return;
    const wasDrag = drag.current.moved;
    drag.current = null;
    if (wasDrag) {
      // Encaixa suavemente na borda horizontal mais próxima.
      const snapped = clamp(pos.x + size / 2 < window.innerWidth / 2 ? 14 : window.innerWidth - size - 14, pos.y);
      setPos(snapped);
      localStorage.setItem('fab-pos', JSON.stringify(snapped));
    } else {
      setOpen((o) => !o);
    }
  };

  const openLeft = pos.x + size / 2 > window.innerWidth / 2;
  const openUp = pos.y + size / 2 > window.innerHeight / 2;

  return (
    <>
      {open && <div className="fixed inset-0 z-[55]" onClick={() => setOpen(false)} aria-hidden />}
      <div className="fixed z-[60]" style={{ left: pos.x, top: pos.y, width: size, height: size }}>
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, scale: 0.6, y: openUp ? 14 : -14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.7, y: openUp ? 10 : -10 }}
              transition={{ type: 'spring', damping: 20, stiffness: 340 }}
              className="card absolute w-60 p-2"
              style={{
                [openLeft ? 'right' : 'left']: 0,
                [openUp ? 'bottom' : 'top']: size + 12,
                transformOrigin: `${openLeft ? 'right' : 'left'} ${openUp ? 'bottom' : 'top'}`,
              } as React.CSSProperties as never}
            >
              <p className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-wide opacity-60">Acesso rápido</p>
              <div className="max-h-[55dvh] overflow-y-auto">
                {options.map((o, i) => (
                  <motion.button key={o.route + o.label} initial={{ opacity: 0, x: openLeft ? 12 : -12 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left font-semibold transition hover:bg-rosa/60 dark:hover:bg-[#4a2c1a]"
                    onClick={() => { setOpen(false); onPick(o.route); }}>
                    <span className="text-terracota">{o.icon}</span>{o.label}
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          aria-label="Acesso rápido"
          className="fab-breathe flex h-full w-full touch-none items-center justify-center overflow-hidden rounded-full border-2 border-white/80 bg-nude shadow-xl dark:border-[#5a3a26]"
          animate={{ rotate: open ? 8 : 0, scale: open ? 0.94 : 1 }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => { drag.current = null; }}
        >
          <img src={brand.symbol} alt="" draggable={false} className="pointer-events-none w-[86%] select-none" />
        </motion.button>
      </div>
    </>
  );
}
