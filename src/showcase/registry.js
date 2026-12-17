import { Briefcase, GraduationCap, Award, Layers, Cloud, ScanSearch, Cpu, FolderGit2 } from 'lucide-react';

// What each kind of entry is, for its icon and label. Add a kind here and its
// entries get an icon everywhere they appear.
export const KINDS = {
  project: { icon: FolderGit2, label: 'Project' },
  role: { icon: Briefcase, label: 'Role' },
  degree: { icon: GraduationCap, label: 'Education' },
  award: { icon: Award, label: 'Award' },
};

// Icons for the What I do areas, by area id.
export const AREA_ICONS = {
  fullstack: Layers,
  cloud: Cloud,
  ai: ScanSearch,
  cs: Cpu,
  systems: Cpu,
};

// Bento cell sizes. `units` is how many grid squares the cell covers at each breakpoint
// (columns × rows), used to work out the hatched filler that squares off the grid.
// Grid: 2 columns on phones, 4 from `sm`, 6 from `lg`.
export const SIZES = {
  xl: { cls: 'col-span-2 sm:col-span-4 lg:col-span-4 lg:row-span-2', units: { base: 2, sm: 4, lg: 8 } },
  l:  { cls: 'col-span-2 sm:col-span-2 lg:col-span-3', units: { base: 2, sm: 2, lg: 3 } },
  m:  { cls: 'col-span-2 sm:col-span-2 lg:col-span-2', units: { base: 2, sm: 2, lg: 2 } },
  s:  { cls: 'col-span-1 sm:col-span-1 lg:col-span-1', units: { base: 1, sm: 1, lg: 1 } },
};
export const COLUMNS = { base: 2, sm: 4, lg: 6 };

// A project's picture: its cover, else its first still. Never a video's first
// frame; a project without a good capture gets a designed cover instead.
export const thumbOf = (p) => p.cover ?? p.items?.[0]?.src ?? null;

// Months between two ISO dates (end null = today), at least 1.
export function monthsBetween(startIso, endIso) {
  const s = new Date(`${startIso}T00:00:00Z`);
  const e = endIso ? new Date(`${endIso}T00:00:00Z`) : new Date();
  const months = (e.getUTCFullYear() - s.getUTCFullYear()) * 12 + (e.getUTCMonth() - s.getUTCMonth()) + 1;
  return Math.max(1, months);
}
