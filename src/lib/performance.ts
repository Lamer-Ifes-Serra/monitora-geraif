/** Meta de Performance Ratio usada nas faixas de classificação. */
export const PR_TARGET = 0.8;
export const PR_WARN = 0.75;

export function prBand(pr: number): 'good' | 'ok' | 'low' {
  return pr >= PR_TARGET ? 'good' : pr >= PR_WARN ? 'ok' : 'low';
}

/** Perdas IEC 61724-1: Lc = Yr − Ya (captura), Lu = Ya − Yf (sistema). */
export function yieldLosses(yr: number, ya: number, yf: number) {
  const lc = Math.max(0, yr - ya), lu = Math.max(0, ya - yf);
  const share = (v: number) => (yr > 0 ? v / yr : 0);
  return { lc, lu, yfShare: share(yf), lcShare: share(lc), luShare: share(lu) };
}
