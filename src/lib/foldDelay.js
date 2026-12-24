// The wait before something in an opening panel moves, from how far down it is.
export const foldDelay = (top) => Math.round(Math.min(420, 40 + Math.max(0, top) * 0.9));
