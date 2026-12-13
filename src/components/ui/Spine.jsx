// The column every listed section hangs off. The sphere's strands (StrandField)
// run down this line and peel off to a node beside each item; the faint line
// stays when there are no strands (reduced motion, before they arrive).
export default function Spine({ children, className = '' }) {
  return (
    <div className={`relative pl-7 sm:pl-12 lg:pl-16 ${className}`}>
      <span
        data-strand="spine"
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-[6px] top-0 w-px bg-bone/10 sm:left-[10px] lg:left-[14px]"
      />
      {children}
    </div>
  );
}

// Marks where an item's node sits: put it inside the item's title row.
export function SpineNode() {
  return <span data-strand="node" aria-hidden="true" className="pointer-events-none inline-block h-0 w-0 align-middle" />;
}
