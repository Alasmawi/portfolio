import Lines from './Lines';
import { REBOOT_JOURNEY } from '../../data/rebootJourney';

// The 01Edu program isn't semester-based like UOB: it runs as two phases, drawn
// as two connected stops. The one still running has the full-strength marker.
export default function ProgramJourney({ color = '#1CCFC9' }) {
  return (
    <ol className="flex max-w-[60ch] py-4">
      {REBOOT_JOURNEY.map((stage, i) => (
        <li key={stage.id} className="flex-1">
          <div className="fold-in flex items-center" aria-hidden="true">
            <span className={`h-2.5 w-2.5 shrink-0 ${stage.status === 'active' ? '' : 'opacity-50'}`} style={{ backgroundColor: color }} />
            {i < REBOOT_JOURNEY.length - 1 && <span className="h-px flex-1" style={{ backgroundColor: `${color}40` }} />}
          </div>
          <div className="mt-2.5 pr-4">
            <p className="text-[15px] font-semibold text-text-primary"><Lines>{stage.phase}</Lines></p>
            <p className="text-[14px] text-text-muted"><Lines>{stage.duration}</Lines></p>
            <p className="mt-1.5 text-[15px] leading-relaxed text-text-primary/75"><Lines>{stage.description}</Lines></p>
          </div>
        </li>
      ))}
    </ol>
  );
}
