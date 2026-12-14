/** Frases automáticas da Análise rápida da Visão Geral (limiares fixos). */
export type InsightInput = {
  pr: number | null; prTarget?: number;
  energy: number; climateExpected: number | null;
  inverterEnergy: Record<string, number | null>;
  dataValid: number | null; // % de leituras meteorológicas válidas
  stringAlerts: string[];
};
export type Insight = { tone: 'good' | 'warn' | 'info'; text: string };
const pct = (v: number, d = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });

export function buildInsights(i: InsightInput): Insight[] {
  const out: Insight[] = [];
  const target = i.prTarget ?? 0.8;
  if (i.pr != null && i.pr > 0) out.push(i.pr >= target
    ? { tone: 'good', text: `PR de ${pct(i.pr * 100)}%, acima da meta de ${pct(target * 100, 0)}%.` }
    : { tone: 'warn', text: `PR de ${pct(i.pr * 100)}%, abaixo da meta de ${pct(target * 100, 0)}%.` });
  if (i.climateExpected && i.energy > 0) {
    const d = (i.energy / i.climateExpected - 1) * 100;
    out.push({ tone: d >= -5 ? 'good' : 'warn', text: `Geração ${pct(Math.abs(d), 0)}% ${d >= 0 ? 'acima' : 'abaixo'} do esperado pelo clima.` });
  }
  const per35 = Object.entries(i.inverterEnergy).filter(([id, e]) => id !== 'INV04' && e != null && e > 0) as [string, number][];
  if (per35.length >= 2) {
    const mean = per35.reduce((a, [, e]) => a + e, 0) / per35.length;
    const worst = per35.reduce((a, b) => (b[1] < a[1] ? b : a));
    const d = (1 - worst[1] / mean) * 100;
    if (d >= 10) out.push({ tone: 'warn', text: `${worst[0]} gerou ${pct(d, 0)}% abaixo da média dos inversores de mesma potência.` });
  }
  if (i.stringAlerts.length) out.push({ tone: 'warn', text: `Strings com possível anomalia: ${i.stringAlerts.slice(0, 4).join(', ')}.` });
  if (i.dataValid != null) out.push({ tone: i.dataValid >= 95 ? 'good' : 'warn', text: `Sensores com ${pct(i.dataValid, 0)}% das leituras válidas.` });
  if (!out.length) out.push({ tone: 'info', text: 'Sem medições reais suficientes para analisar o período.' });
  return out.slice(0, 5);
}

/** Strings com corrente média abaixo de 70% da mediana do inversor. */
export function stringAnomalies(inv: string, chans: { type: string; channel: number; meanCurrent: number | null }[]) {
  const s = chans.filter(c => c.type === 'string' && c.meanCurrent != null && c.meanCurrent > 0.05);
  if (s.length < 3) return [];
  const sorted = s.map(c => c.meanCurrent!).sort((a, b) => a - b);
  const med = sorted[Math.floor(sorted.length / 2)]!;
  return s.filter(c => c.meanCurrent! < med * 0.7).map(c => `${inv} PV${c.channel}`);
}
