import { useCallback, useId, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { foldDelay } from '../../lib/foldDelay';

// Detail that is a tap away rather than on the page. The sections were each
// two or three screens of prose open by default; a card now shows what it is
// and one line of why, and this holds the rest.
//
// The toggle sits under the panel, so the thing you pressed stays where your
// pointer is while the content opens above the fold line it marks.
//
// The panel opens and its text rises into it line by line (Lines); markers and
// rules carry `fold-in` and arrive with the line they sit beside. Closing is
// quicker: the text fades and the panel shuts behind it.
const EASE = [0.2, 0.7, 0.1, 1];
export default function Fold({ more = 'Show more', less = 'Show less', color, className = '', children }) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const panelId = useId();
  const stagger = useCallback((panel) => {
    if (!panel) return;
    const from = panel.getBoundingClientRect().top;
    panel.querySelectorAll('.fold-in').forEach((el) => {
      el.style.animationDelay = `${foldDelay(el.getBoundingClientRect().top - from)}ms`;
    });
  }, []);

  return (
    <div className={className}>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            key="panel"
            ref={stagger}
            data-fold=""
            className="overflow-hidden"
            initial={reduce ? false : { height: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={reduce ? undefined : { height: 0, opacity: 0, transition: { height: { duration: 0.3, ease: EASE, delay: 0.06 }, opacity: { duration: 0.16 } } }}
            transition={{ duration: 0.45, ease: EASE }}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-[16px] font-semibold text-accent-body transition-colors hover:text-accent-bright"
        style={color ? { color } : undefined}
      >
        {open ? less : more}
        <ChevronDown size={16} aria-hidden="true" className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>
    </div>
  );
}
