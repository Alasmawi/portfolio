import LoadImg from './LoadImg';

// An organisation's mark. `ratio` is the file's own width over height: it
// holds the mark's exact space, with a skeleton in it, until the file arrives.
export default function Logo({ src, ratio, className = '' }) {
  return (
    <span className={`relative block shrink-0 ${className}`} style={{ aspectRatio: ratio }}>
      <LoadImg src={src} alt="" className="block h-full w-full object-contain" />
    </span>
  );
}
