import Lines from './Lines';

// A short list with square markers in the organisation's colour, used on the
// Experience and Education cards.
export default function Points({ items, color, className = '' }) {
  return (
    <ul className={`max-w-[60ch] space-y-2 ${className}`}>
      {items.map((point) => (
        <li key={point} className="flex gap-3 text-[16px] leading-relaxed text-text-primary/85">
          <span className="fold-in mt-[11px] h-1 w-1 shrink-0" style={{ backgroundColor: color }} aria-hidden="true" />
          <Lines>{point}</Lines>
        </li>
      ))}
    </ul>
  );
}
