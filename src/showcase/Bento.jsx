import { motion, useReducedMotion } from 'framer-motion';
import Hatch from './Hatch';
import { COLUMNS, SIZES } from './registry';

const EASE = [0.2, 0.7, 0.1, 1];

const BP_VISIBILITY = {
  base: 'sm:hidden',
  sm: 'hidden sm:block lg:hidden',
  lg: 'hidden lg:block',
};

// cells: [{ key, size: 'xl'|'l'|'m'|'s', children, onOpen?, label?, strand?: boolean }]
export default function Bento({ cells, className = '' }) {
  const reduce = useReducedMotion();

  const totals = { base: 0, sm: 0, lg: 0 };
  for (const cell of cells) {
    const units = SIZES[cell.size]?.units ?? SIZES.m.units;
    totals.base += units.base;
    totals.sm += units.sm;
    totals.lg += units.lg;
  }

  const fillers = [];
  // Squares off the last row on wide screens only: on a phone or tablet the
  // hatched squares read as stray boxes, not as a finished grid.
  for (const bp of ['lg']) {
    const cols = COLUMNS[bp];
    const rem = (cols - (totals[bp] % cols)) % cols;
    for (let k = 0; k < rem; k++) {
      fillers.push({ key: `hatch-${bp}-${k}`, cls: BP_VISIBILITY[bp] });
    }
  }

  return (
    <div
      className={`grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 grid-flow-dense auto-rows-[minmax(132px,auto)] gap-px bg-bone/15 border border-bone/15 ${className}`}
    >
      {cells.map((cell, i) => {
        const sizeCfg = SIZES[cell.size] ?? SIZES.m;
        const hasStrand = cell.strand ?? (cell.size === 'xl' || cell.size === 'l');
        const isButton = typeof cell.onOpen === 'function';
        const Tag = isButton ? motion.button : motion.div;
        const motionProps = reduce
          ? {}
          : {
              initial: { opacity: 0, y: 14 },
              whileInView: { opacity: 1, y: 0 },
              viewport: { once: true, margin: '-8% 0px' },
              transition: { duration: 0.6, delay: i * 0.04, ease: EASE },
            };

        return (
          <Tag
            key={cell.key}
            {...(isButton ? { type: 'button', onClick: cell.onOpen, 'aria-label': cell.label } : {})}
            {...(hasStrand ? { 'data-strand': 'card' } : {})}
            {...motionProps}
            className={`relative flex flex-col bg-[#0E0F12] p-5 sm:p-6 ${sizeCfg.cls} ${
              isButton
                ? 'text-left transition-colors hover:bg-[#15171C] focus-visible:outline focus-visible:outline-1 focus-visible:outline-bone'
                : ''
            }`}
          >
            {cell.children}
          </Tag>
        );
      })}
      {fillers.map((f) => (
        <Hatch key={f.key} className={`col-span-1 row-span-1 bg-[#0E0F12] ${f.cls}`} />
      ))}
    </div>
  );
}
