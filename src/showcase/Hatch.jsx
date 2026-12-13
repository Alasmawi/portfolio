import { useId } from 'react';

export default function Hatch({ className = '' }) {
  const id = `hatch-${useId().replace(/:/g, '')}`;

  return (
    <div aria-hidden="true" className={`pointer-events-none relative h-full w-full overflow-hidden ${className}`}>
      <svg className="block h-full w-full" width="100%" height="100%" aria-hidden="true">
        <defs>
          <pattern id={id} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="7" stroke="rgba(239,233,221,0.10)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
    </div>
  );
}
