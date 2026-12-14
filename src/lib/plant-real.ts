import { queryOptions, useQuery } from '@tanstack/react-query';
import { getPlantRealDay, getPlantDailyRange, getInverterOps, type PlantRealPoint, type PlantRealWeather } from '@/lib/inverter.functions';
import type { RealDaily } from '@/lib/period-data';

export const PLANT_KWP = 119;
export const INV_NOMINAL: Record<string, number> = { INV01: 35, INV02: 35, INV03: 35, INV04: 14 };

export const plantRealDayOptions = (date: string) =>
  queryOptions({ queryKey: ['plant-real-day', date], queryFn: () => getPlantRealDay({ data: { date } }), staleTime: 300000 });

/** Dados reais do dia (inversores + estação). Retorna null enquanto não houver medição de inversores na data. */
export function usePlantRealDay(date: string, enabled: boolean) {
  const q = useQuery({ ...plantRealDayOptions(date), enabled });
  return enabled && q.data?.hasData ? q.data : null;
}

/** Indicadores IEC 61724-1 a partir de energia (kWh) e irradiação (kWh/m²). */
export function plantIndicators(energyKwh: number, irradiationKwhM2: number, kwp = PLANT_KWP) {
  const yf = energyKwh / kwp;
  const yr = irradiationKwhM2; // G_ref = 1 kW/m²
  return { yf, yr, pr: yr > 0 ? yf / yr : 0, cf: energyKwh / (kwp * 24) };
}

/** Temperatura de módulo estimada pelo modelo NOCT (45 °C) — não há sensor no módulo. */
export const estimateModuleTemp = (tamb: number, ghi: number) => tamb + ((45 - 20) / 800) * ghi;

/** Todos os dias com energia real da usina, indexados por data (YYYY-MM-DD). */
export function useRealDaily(): RealDaily | undefined {
  const q = useQuery({
    queryKey: ['plant-daily-range', 'all'],
    queryFn: () => getPlantDailyRange({ data: { start: '2022-01-01', end: '2026-12-31' } }),
    staleTime: 300000,
  });
  const ops = useQuery({
    queryKey: ['inverter-ops-daily', 'all'],
    queryFn: () => getInverterOps({ data: { start: '2022-01-01', end: '2026-12-31' } }),
    staleTime: 300000,
  });
  if (!q.data) return undefined;
  // Disponibilidade operacional: blocos com PAC > 0 ÷ blocos com sol útil (somados nos inversores).
  const acc = new Map<string, { on: number; sun: number }>();
  for (const o of ops.data ?? []) {
    const a = acc.get(o.day) ?? { on: 0, sun: 0 };
    a.on += Math.min(o.onBlocks, o.sunBlocks); a.sun += o.sunBlocks; acc.set(o.day, a);
  }
  return Object.fromEntries(q.data.map(d => {
    const a = acc.get(d.day);
    return [d.day, { energy: d.energy, irradiation: d.irradiation, ...(a && a.sun > 0 ? { availability: (a.on / a.sun) * 100 } : {}) }];
  }));
}

/** Parâmetros do modelo de potência esperada (um único lugar). */
export const MODEL_PARAMS = { kwp: PLANT_KWP, gamma: -0.004, pacMax: 119 };

/** Potência esperada (kW): kWp × GHI/1000 × (1 + γ(Tcel − 25)), limitada à potência AC. */
export function expectedPower(ghi: number, tamb: number, p = MODEL_PARAMS) {
  if (ghi <= 0) return 0;
  const tcel = estimateModuleTemp(tamb, ghi);
  return Math.min(p.pacMax, Math.max(0, p.kwp * (ghi / 1000) * (1 + p.gamma * (tcel - 25))));
}

/** Série de 15 min medida × modelada a partir do dia real. */
export function realModelSeries(series: PlantRealPoint[], weather: PlantRealWeather[]) {
  const pacBy = new Map<string, number[]>();
  for (const p of series) {
    if (p.pac === null) continue;
    const [h, m] = p.time.split(':').map(Number);
    const k = `${String(h).padStart(2, '0')}:${String(Math.floor(m! / 15) * 15).padStart(2, '0')}`;
    (pacBy.get(k) ?? pacBy.set(k, []).get(k)!).push(p.pac);
  }
  return weather.flatMap(w => {
    const vals = pacBy.get(w.time);
    if (!vals?.length || w.ghi === null || w.tamb === null) return [];
    const measured = vals.reduce((a, b) => a + b, 0) / vals.length;
    const modeled = expectedPower(w.ghi, w.tamb);
    return [{ time: w.time, measured: +measured.toFixed(2), modeled: +modeled.toFixed(2), residual: +(measured - modeled).toFixed(2), ghiMeasured: w.ghi, poaModeled: NaN, tamb: w.tamb }];
  });
}

export function correlation(a: number[], b: number[]) {
  const n = a.length; if (n < 2) return NaN;
  const ma = a.reduce((s, v) => s + v, 0) / n, mb = b.reduce((s, v) => s + v, 0) / n;
  let c = 0, va = 0, vb = 0;
  for (let i = 0; i < n; i++) { c += (a[i]! - ma) * (b[i]! - mb); va += (a[i]! - ma) ** 2; vb += (b[i]! - mb) ** 2; }
  return va && vb ? c / Math.sqrt(va * vb) : NaN;
}
