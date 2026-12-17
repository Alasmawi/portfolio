// Small helpers the showcase components share.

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
