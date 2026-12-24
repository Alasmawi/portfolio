import Lines from './Lines';
import { UOB_COURSEWORK } from '../../data/uobCoursework';

// A selection of the degree's coursework, grouped and named. It is a
// selection, not the transcript, so nothing here counts courses or says how
// many are left out. Each group reads as one line of text: it already sits
// inside the card's fold, so it has no toggle of its own.
const GROUPS = [
  { id: 'cloud', label: 'Cloud and networking' },
  { id: 'fullstack', label: 'Software and data' },
  { id: 'cs', label: 'CS foundations' },
  { id: 'ai', label: 'AI and maths' },
];

export default function CourseworkModule() {
  return (
    <dl className="max-w-[64ch] space-y-3 py-4">
      {GROUPS.map((g) => {
        const courses = UOB_COURSEWORK.filter((c) => c.pillar === g.id);
        if (!courses.length) return null;
        return (
          <div key={g.id}>
            <dt className="text-[15px] font-semibold text-text-primary"><Lines>{g.label}</Lines></dt>
            <dd className="mt-0.5 text-[15px] leading-relaxed text-text-primary/75"><Lines>{courses.map((c) => c.title).join(', ')}</Lines></dd>
          </div>
        );
      })}
    </dl>
  );
}
