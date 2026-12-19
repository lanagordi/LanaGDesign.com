export const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
export const range = (p, start, end) => clamp((p - start) / (end - start));
export const smooth = (p) => { const t = clamp(p); return t * t * (3 - 2 * t); };
export function heroState(p) {
  p = clamp(p);
  return {
    first: 1 - smooth(range(p, .35, .47)),
    second: smooth(range(p, .46, .58)) * (1 - smooth(range(p, .89, 1))),
    video: 0.6 + p * 8.35,
    visual: 1 - smooth(range(p, .9, 1)) * .94,
    chapter: p < .47 ? 1 : 2,
  };
}
export const wordReveal = (p, index, total) => smooth(range(p, .06 + (index / total) * .72, .06 + (index / total) * .72 + .12));
