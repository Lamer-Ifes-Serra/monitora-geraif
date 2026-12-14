import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { weatherBounds, validWeatherDate } from '@/lib/weather-data';

const qualityPeriodInput = z.object({ granularity: z.enum(['day', 'week', 'month', 'year', 'all']), date: z.string().refine(validWeatherDate) });

export const INVERTER_IDS = ['INV01', 'INV02', 'INV03', 'INV04'] as const;

export type InverterReading = {
  inverter_id: string; serial: string | null; reading_at: string;
  active_power_kw: number | null; current_a: number | null; current_b: number | null; current_c: number | null; internal_temp: number | null;
};

/** Início (UTC ISO) do bloco de 15 min de um instante; padrão único do site, alinhado à estação. */
export const slot15 = (iso: string) => { const t = new Date(iso).getTime(); return new Date(t - (t % 900000)).toISOString(); };

/** Agrega leituras em blocos de 15 min (média dos campos numéricos válidos) por chave de grupo. */
export function average15<T extends { reading_at: string }>(rows: T[], group: (r: T) => string, fields: (keyof T)[]): T[] {
  const acc = new Map<string, { base: T; sums: Record<string, number>; counts: Record<string, number> }>();
  for (const r of rows) {
    const at = slot15(r.reading_at); const k = `${group(r)}|${at}`;
    let a = acc.get(k);
    if (!a) { a = { base: { ...r, reading_at: at }, sums: {}, counts: {} }; acc.set(k, a); }
    for (const f of fields) {
      const raw = r[f] as unknown; if (raw === null || raw === undefined || raw === '') continue;
      const v = Number(raw); if (!Number.isFinite(v)) continue;
      a.sums[f as string] = (a.sums[f as string] ?? 0) + v; a.counts[f as string] = (a.counts[f as string] ?? 0) + 1;
    }
  }
  return [...acc.values()].map(({ base, sums, counts }) => {
    const out = { ...base } as Record<string, unknown>;
    for (const f of fields) out[f as string] = counts[f as string] ? Math.round((sums[f as string]! / counts[f as string]!) * 100) / 100 : null;
    return out as T;
  }).sort((a, b) => a.reading_at.localeCompare(b.reading_at));
}

const AC_FIELDS = ['active_power_kw', 'current_a', 'current_b', 'current_c', 'internal_temp'] as const;

export type InverterDaily = { inverter_id: string; day: string; energy_kwh: number | null; revenue_brl: number | null };

export const getInverterMetadata = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from('inverter_readings').select('reading_at').order('reading_at', { ascending: false }).limit(1).maybeSingle();
    if (error) throw new Error('Não foi possível consultar os inversores.');
    const last = data?.reading_at ?? null;
    return { defaultDate: last ? new Date(new Date(last).getTime() - 3 * 3600000).toISOString().slice(0, 10) : null };
  });

export const getInverterDay = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(input))
  .handler(async ({ data, context }) => {
    const start = `${data.date}T03:00:00Z`;
    const end = new Date(new Date(start).getTime() + 86400000).toISOString();
    const [readings, daily] = await Promise.all([
      context.supabase.from('inverter_readings').select('inverter_id,serial,reading_at,active_power_kw,current_a,current_b,current_c,internal_temp')
        .in('inverter_id', [...INVERTER_IDS]).gte('reading_at', start).lt('reading_at', end).order('reading_at').limit(2000),
      context.supabase.from('inverter_daily').select('inverter_id,day,energy_kwh,revenue_brl')
        .in('inverter_id', [...INVERTER_IDS, 'USINA']).order('day').limit(2000),
    ]);
    if (readings.error || daily.error) throw new Error('Não foi possível consultar os inversores.');
    return { readings: average15((readings.data ?? []) as InverterReading[], r => r.inverter_id, [...AC_FIELDS]), daily: (daily.data ?? []) as InverterDaily[] };
  });

export type InverterDcReading = {
  inverter_id: string; reading_at: string; channel_type: 'mppt' | 'string'; channel: number;
  power_kw: number | null; voltage_v: number | null; current_a: number | null;
};

export const getInverterDcDay = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), inverterId: z.enum(INVERTER_IDS) }).parse(input))
  .handler(async ({ data, context }) => {
    const start = `${data.date}T03:00:00Z`;
    const end = new Date(new Date(start).getTime() + 86400000).toISOString();
    const all: InverterDcReading[] = [];
    for (let from = 0; from < 20000; from += 1000) {
      const { data: rows, error } = await context.supabase.from('inverter_dc_readings')
        .select('inverter_id,reading_at,channel_type,channel,power_kw,voltage_v,current_a')
        .eq('inverter_id', data.inverterId).gte('reading_at', start).lt('reading_at', end)
        .order('reading_at').order('channel_type').order('channel').range(from, from + 999);
      if (error) throw new Error('Não foi possível consultar MPPTs e strings.');
      all.push(...((rows ?? []) as InverterDcReading[]));
      if (!rows || rows.length < 1000) break;
    }
    return average15(all, r => `${r.channel_type}${r.channel}`, ['power_kw', 'voltage_v', 'current_a']);
  });

export type PlantRealPoint = {
  time: string;
  pac: number | null;
  inv: Record<string, { pac: number | null; pdc: number | null; idc: number | null; vdc: number | null; iac: number | null; temp: number | null; q: number | null }>;
};
export type PlantRealWeather = { time: string; ghi: number | null; ghi2: number | null; tamb: number | null };

const hhmm = (iso: string) => new Date(new Date(iso).getTime() - 3 * 3600000).toISOString().slice(11, 16);
const num = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number(v));

/** Consolida um dia real: AC, MPPTs e estação, todos em blocos de 15 min, MPPTs somados por inversor e estação meteorológica (15 min). */
export const getPlantRealDay = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(input))
  .handler(async ({ data, context }) => {
    const start = `${data.date}T03:00:00Z`;
    const end = new Date(new Date(start).getTime() + 86400000).toISOString();
    const sb = context.supabase;
    const [ac, daily, weather] = await Promise.all([
      sb.from('inverter_readings').select('inverter_id,reading_at,active_power_kw,current_a,current_b,current_c,internal_temp,reactive_kvar')
        .in('inverter_id', [...INVERTER_IDS]).gte('reading_at', start).lt('reading_at', end).order('reading_at').limit(5000),
      sb.from('inverter_daily').select('inverter_id,energy_kwh').eq('day', data.date),
      sb.from('weather_readings').select('reading_at,ghi_pyra_avg,ghi_net_avg,air_temp_avg').gt('reading_at', new Date(new Date(start).getTime() + 60000).toISOString()).lt('reading_at', new Date(new Date(end).getTime() + 60000).toISOString()).order('reading_at').limit(200),
    ]);
    if (ac.error || daily.error || weather.error) throw new Error('Não foi possível consultar os dados reais do dia.');
    const dc: { inverter_id: string; reading_at: string; channel: number; power_kw: unknown; voltage_v: unknown; current_a: unknown }[] = [];
    for (let from = 0; from < 20000; from += 1000) {
      const { data: rows, error } = await sb.from('inverter_dc_readings').select('inverter_id,reading_at,channel,power_kw,voltage_v,current_a')
        .eq('channel_type', 'mppt').gte('reading_at', start).lt('reading_at', end).order('reading_at').order('inverter_id').order('channel').range(from, from + 999);
      if (error) throw new Error('Não foi possível consultar os dados DC.');
      dc.push(...(rows ?? []));
      if (!rows || rows.length < 1000) break;
    }
    const map = new Map<string, PlantRealPoint>();
    const point = (t: string) => { let p = map.get(t); if (!p) { p = { time: t, pac: null, inv: {} }; map.set(t, p); } return p; };
    const slot = (p: PlantRealPoint, id: string) => (p.inv[id] ??= { pac: null, pdc: null, idc: null, vdc: null, iac: null, temp: null, q: null });
    const acRows = average15((ac.data ?? []) as (InverterReading & { reactive_kvar: number | null })[], r => r.inverter_id, [...AC_FIELDS, 'reactive_kvar']);
    for (const r of acRows) {
      const s = slot(point(hhmm(r.reading_at)), r.inverter_id);
      if (s.pac !== null) continue; // ignora leitura duplicada no mesmo horário
      const phases = [r.current_a, r.current_b, r.current_c].map(num).filter((v): v is number => v !== null);
      s.pac = num(r.active_power_kw); s.temp = num(r.internal_temp); s.q = num(r.reactive_kvar);
      s.iac = phases.length ? phases.reduce((a, b) => a + b, 0) / phases.length : null;
    }
    const vAcc = new Map<string, number[]>();
    const dc15 = average15(dc, r => `${r.inverter_id}|${(r as { channel?: number }).channel}`, ['power_kw', 'voltage_v', 'current_a']);
    for (const r of dc15) {
      const t = hhmm(r.reading_at); const s = slot(point(t), r.inverter_id);
      const p = num(r.power_kw), i = num(r.current_a), v = num(r.voltage_v);
      if (p !== null) s.pdc = (s.pdc ?? 0) + p;
      if (i !== null) s.idc = (s.idc ?? 0) + i;
      if (v !== null && v > 0) { const k = `${t}|${r.inverter_id}`; (vAcc.get(k) ?? vAcc.set(k, []).get(k)!).push(v); }
    }
    for (const [k, vs] of vAcc) { const [t, id] = k.split('|'); slot(map.get(t!)!, id!).vdc = vs.reduce((a, b) => a + b, 0) / vs.length; }
    const series = [...map.values()].sort((a, b) => a.time.localeCompare(b.time));
    for (const p of series) { const vals = Object.values(p.inv).map(s => s.pac).filter((v): v is number => v !== null); p.pac = vals.length ? vals.reduce((a, b) => a + b, 0) : null; }
    const energy: Record<string, number | null> = {};
    for (const r of daily.data ?? []) energy[r.inverter_id] = num(r.energy_kwh);
    const weatherSeries: PlantRealWeather[] = (weather.data ?? []).map(w => ({ time: hhmm(slot15(new Date(new Date(w.reading_at).getTime() - 900000).toISOString())), ghi: num(w.ghi_pyra_avg), ghi2: num(w.ghi_net_avg), tamb: num(w.air_temp_avg) }));
    return { date: data.date, hasData: (ac.data ?? []).length > 0, series, energy, weather: weatherSeries };
  });

export type PlantDailyRow = { day: string; energy: number; irradiation: number | null; tempFactor: number | null };

/** Energia diária real da usina (USINA) e irradiação diária (kWh/m²) da estação, para um intervalo de datas. */
export const getPlantDailyRange = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({ start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(input))
  .handler(async ({ data, context }) => {
    const sb = context.supabase;
    const { data: daily, error } = await sb.from('inverter_daily').select('day,energy_kwh')
      .eq('inverter_id', 'USINA').gte('day', data.start).lte('day', data.end).order('day');
    if (error) throw new Error('Não foi possível consultar a energia diária.');
    const days = (daily ?? []).filter(d => d.energy_kwh !== null);
    if (!days.length) return [] as PlantDailyRow[];
    const first = days[0]!.day, last = days[days.length - 1]!.day;
    const start = `${first}T03:00:00Z`;
    const end = new Date(new Date(`${last}T03:00:00Z`).getTime() + 86400000).toISOString();
    const irr: Record<string, number> = {};
    const tw: Record<string, { g: number; gf: number }> = {};
    for (let from = 0; from < 20000; from += 1000) {
      const { data: rows, error: e } = await sb.from('weather_readings').select('reading_at,ghi_pyra_avg,air_temp_avg')
        .gte('reading_at', start).lt('reading_at', end).order('reading_at').range(from, from + 999);
      if (e) throw new Error('Não foi possível consultar a irradiação.');
      for (const r of rows ?? []) {
        const g = num(r.ghi_pyra_avg); if (g === null) continue;
        const d = new Date(new Date(r.reading_at).getTime() - 3 * 3600000).toISOString().slice(0, 10);
        irr[d] = (irr[d] ?? 0) + (g * 0.25) / 1000; // média de 15 min → kWh/m²
        const ta = num(r.air_temp_avg);
        if (ta !== null && g > 0) { // fator térmico ponderado pela irradiância (NOCT 45 °C, γ −0,4 %/°C)
          const tc = ta + ((45 - 20) / 800) * g; const a = (tw[d] ??= { g: 0, gf: 0 });
          a.g += g; a.gf += g * (1 - 0.004 * (tc - 25));
        }
      }
      if (!rows || rows.length < 1000) break;
    }
    return days.map(d => ({ day: d.day, energy: Number(d.energy_kwh), irradiation: irr[d.day] ?? null, tempFactor: tw[d.day]?.g ? tw[d.day]!.gf / tw[d.day]!.g : null }));
  });

/** Horário da última leitura gravada da estação e dos inversores. */
export const getLatestReadings = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [w, i] = await Promise.all([
      context.supabase.from('weather_readings').select('reading_at').order('reading_at', { ascending: false }).limit(1).maybeSingle(),
      context.supabase.from('inverter_readings').select('reading_at').order('reading_at', { ascending: false }).limit(1).maybeSingle(),
    ]);
    return { weather: w.data?.reading_at ?? null, inverters: i.data?.reading_at ?? null };
  });

export type ChannelReading = { channel: number; hasData: boolean; meanCurrent: number | null; slots: number; lastReading: string | null; current: number | null; voltage: number | null; power: number | null };
export const AC_VAR_KEYS = ['power', 'ia', 'ib', 'ic', 'temp', 'reactive', 'insulation', 'leakage'] as const;
export type AcVarKey = (typeof AC_VAR_KEYS)[number];
/** Recebimento e conteúdo de uma variável AC nas leituras com sol do período. */
export type AcVarStat = { got: number; mean: number | null; min: number | null; max: number | null; last: string | null };
export type AcVars = { total: number } & Record<AcVarKey, AcVarStat>;
export type InverterCoverage = { inverterId: string; acReceived: number; acExpected: number; acVars: AcVars; strings: ChannelReading[]; mppts: ChannelReading[] };

export type QualityGap = { source: string; start: string; end: string; blocks: number };
export type QualityOutlier = { source: string; rule: string; count: number; last: string | null };
export type GapsOutliers = { gapCount: number; gapBlocks: number; gaps: QualityGap[]; outliers: QualityOutlier[] };

/** Lacunas (estação e inversores durante o sol) e valores fora da faixa física ou congelados no período. */
export const getGapsOutliers = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => qualityPeriodInput.parse(input))
  .handler(async ({ data, context }): Promise<GapsOutliers> => {
    const { start, end } = weatherBounds(data.granularity, data.date);
    const { data: res, error } = await context.supabase.rpc('quality_gaps_outliers', { ...(start ? { p_start: start } : {}), ...(end ? { p_end: end } : {}) });
    if (error) throw new Error('Não foi possível verificar lacunas e valores suspeitos.');
    return res as unknown as GapsOutliers;
  });

/** Historical coverage and last original PV observation, aggregated without paging limits. */
export const getInverterCoverage = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => qualityPeriodInput.parse(input))
  .handler(async ({ data, context }) => {
    const { start, end } = weatherBounds(data.granularity, data.date);
    const { data: rows, error } = await context.supabase.rpc('inverter_coverage_period', { ...(start ? { p_start: start } : {}), ...(end ? { p_end: end } : {}) });
    if (error) throw new Error('Não foi possível consultar a cobertura dos inversores.');
    return rows as unknown as InverterCoverage[];
  });

const dayRange = (start: string, end: string) => ({ from: `${start}T03:00:00Z`, to: new Date(new Date(`${end}T03:00:00Z`).getTime() + 86400000).toISOString() });
const rangeInput = z.object({ start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });

export type InverterPeriodRow = { inverterId: string; energy: number | null; days: number; peak: number | null; tempAvg: number | null; tempMax: number | null };

/** Grandezas acumuladas por inversor num intervalo: energia diária somada, pico e temperaturas (blocos de 15 min). */
export const getInverterPeriod = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => rangeInput.parse(input))
  .handler(async ({ data, context }) => {
    const sb = context.supabase; const { from, to } = dayRange(data.start, data.end);
    const { data: daily, error } = await sb.from('inverter_daily').select('inverter_id,day,energy_kwh')
      .in('inverter_id', [...INVERTER_IDS]).gte('day', data.start).lte('day', data.end).order('day').limit(10000);
    if (error) throw new Error('Não foi possível consultar a energia dos inversores.');
    const { data: acAgg, error: e } = await sb.rpc('inverter_ac_period', { p_from: from, p_to: to });
    if (e) throw new Error('Não foi possível consultar as leituras dos inversores.');
    const days = [...new Set((daily ?? []).filter(d => d.energy_kwh !== null).map(d => d.day))].sort();
    const byDay = days.map(day => ({ day, ...Object.fromEntries(INVERTER_IDS.map(id => [id, num((daily ?? []).find(d => d.day === day && d.inverter_id === id)?.energy_kwh)])) })) as ({ day: string } & Record<string, number | null>)[];
    const rows = INVERTER_IDS.map<InverterPeriodRow>(id => {
      const es = (daily ?? []).filter(d => d.inverter_id === id).map(d => num(d.energy_kwh)).filter((v): v is number => v !== null);
      const g = (acAgg ?? []).find(r => r.inverter_id === id);
      return { inverterId: id, energy: es.length ? es.reduce((a, b) => a + b, 0) : null, days: es.length, peak: g?.peak ?? null,
        tempAvg: g?.temp_avg ?? null, tempMax: g?.temp_max ?? null };
    });
    return { rows, byDay };
  });

export type DcPeriodChannel = { type: 'mppt' | 'string'; channel: number; energy: number; meanCurrent: number | null; samples: number };

/** Energia DC acumulada (kWh) e corrente média por MPPT/string de um inversor num intervalo, em blocos de 15 min. */
export const getInverterDcPeriod = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => rangeInput.extend({ inverterId: z.enum(INVERTER_IDS) }).parse(input))
  .handler(async ({ data, context }) => {
    const { from, to } = dayRange(data.start, data.end);
    const { data: rows, error } = await context.supabase.rpc('inverter_dc_period', { p_inverter: data.inverterId, p_from: from, p_to: to });
    if (error) throw new Error('Não foi possível consultar MPPTs e strings.');
    const list = rows ?? [];
    return { days: Number(list[0]?.days ?? 0), channels: list.map<DcPeriodChannel>(r => ({ type: r.channel_type as 'mppt' | 'string', channel: r.channel, energy: r.energy, meanCurrent: r.mean_current, samples: Number(r.samples) })) };
  });

export type InverterOpsDay = { day: string; inverterId: string; sunBlocks: number; onBlocks: number; tempMax: number | null; bands: [number, number, number, number] };

/** Por dia e inversor: blocos de 15 min com sol útil (>50 W/m²), blocos gerando sob sol útil, temperatura máxima e faixas térmicas. */
export const getInverterOps = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => rangeInput.parse(input))
  .handler(async ({ data, context }) => {
    const { from, to } = dayRange(data.start, data.end);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: rows, error } = await (context.supabase.rpc as any)('inverter_ops_daily', { p_from: from, p_to: to });
    if (error) throw new Error('Não foi possível consultar a operação dos inversores.');
    return ((rows ?? []) as { day: string; inverter_id: string; sun_blocks: number; on_blocks: number; temp_max: number | null; t_lt45: number; t_45_55: number; t_55_60: number; t_gt60: number }[])
      .map<InverterOpsDay>(r => ({ day: r.day, inverterId: r.inverter_id, sunBlocks: r.sun_blocks, onBlocks: r.on_blocks, tempMax: r.temp_max,
        bands: [r.t_lt45, r.t_45_55, r.t_55_60, r.t_gt60] }));
  });

export type DcBucket = { label: string; mppts: { channel: number; energy: number }[] };

/** Energia DC por MPPT em vários intervalos (dias, meses ou anos), reutilizando inverter_dc_period. */
export const getInverterDcBuckets = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => z.object({
    inverterId: z.enum(INVERTER_IDS),
    buckets: z.array(rangeInput.extend({ label: z.string().max(20) })).max(40),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const out = await Promise.all(data.buckets.map(async b => {
      const { from, to } = dayRange(b.start, b.end);
      const { data: rows, error } = await context.supabase.rpc('inverter_dc_period', { p_inverter: data.inverterId, p_from: from, p_to: to });
      if (error) throw new Error('Não foi possível consultar a evolução dos MPPTs.');
      return { label: b.label, mppts: (rows ?? []).filter(r => r.channel_type === 'mppt').map(r => ({ channel: r.channel, energy: r.energy })) } satisfies DcBucket;
    }));
    return out;
  });

export type MpptVoltageDay = { day: string; mppts: { channel: number; mean: number; min: number; max: number }[] };

/** Tensão DC por MPPT, por dia (média, mínima e máxima enquanto o MPPT gera > 0,2 kW). Limitado a 62 dias. */
export const getMpptVoltageDaily = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => rangeInput.extend({ inverterId: z.enum(INVERTER_IDS) }).parse(input))
  .handler(async ({ data, context }) => {
    const { from, to } = dayRange(data.start, data.end);
    if (new Date(to).getTime() - new Date(from).getTime() > 62 * 86400000) return { limited: true, days: [] as MpptVoltageDay[] };
    const acc = new Map<string, Map<number, number[]>>();
    for (let off = 0; off < 80000; off += 1000) {
      const { data: rows, error } = await context.supabase.from('inverter_dc_readings').select('reading_at,channel,voltage_v,power_kw')
        .eq('inverter_id', data.inverterId).eq('channel_type', 'mppt').gt('power_kw', 0.2).gt('voltage_v', 0)
        .gte('reading_at', from).lt('reading_at', to).order('reading_at').order('channel').range(off, off + 999);
      if (error) throw new Error('Não foi possível consultar a tensão dos MPPTs.');
      for (const r of rows ?? []) {
        const day = new Date(new Date(r.reading_at).getTime() - 3 * 3600000).toISOString().slice(0, 10);
        const m = acc.get(day) ?? acc.set(day, new Map()).get(day)!;
        (m.get(r.channel) ?? m.set(r.channel, []).get(r.channel)!).push(Number(r.voltage_v));
      }
      if (!rows || rows.length < 1000) break;
    }
    const days = [...acc].sort(([a], [b]) => a.localeCompare(b)).map(([day, m]) => ({ day, mppts: [...m].sort(([a], [b]) => a - b)
      .map(([channel, v]) => ({ channel, mean: v.reduce((a, b) => a + b, 0) / v.length, min: Math.min(...v), max: Math.max(...v) })) }));
    return { limited: false, days };
  });

export type DcElecDay = { day: string; inverterId: string; energy: number; opBlocks: number; inRange: number; vAvg: number | null; vMin: number | null; vMax: number | null; iAvg: number | null; iMax: number | null; hGhi: number | null };

/** Resumo diário DC por inversor (energia, tensão, corrente, tempo na faixa) + irradiação do dia. */
export const getDcElecDaily = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => rangeInput.parse(input))
  .handler(async ({ data, context }) => {
    const { from, to } = dayRange(data.start, data.end);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: rows, error } = await (context.supabase.rpc as any)('inverter_dc_elec_daily', { p_from: from, p_to: to });
    if (error) throw new Error('Não foi possível consultar o resumo DC.');
    return ((rows ?? []) as { day: string; inverter_id: string; energy: unknown; op_blocks: unknown; in_range: unknown; v_avg: unknown; v_min: unknown; v_max: unknown; i_avg: unknown; i_max: unknown; h_ghi: unknown }[]).map<DcElecDay>(r => ({
      day: String(r.day), inverterId: String(r.inverter_id), energy: Number(r.energy) || 0, opBlocks: Number(r.op_blocks) || 0, inRange: Number(r.in_range) || 0,
      vAvg: num(r.v_avg), vMin: num(r.v_min), vMax: num(r.v_max), iAvg: num(r.i_avg), iMax: num(r.i_max), hGhi: num(r.h_ghi),
    }));
  });

export type SourceCounts = { weather: number; ac: number; dc: number; daily: number; weatherFirst: string | null; weatherLast: string | null; invFirst: string | null; invLast: string | null; dcFirst: string | null; dcLast: string | null; dailyFirst: string | null; dailyLast: string | null };

/** Contagem real de registros guardados por origem de dados e intervalo coberto. */
export const getSourceCounts = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => qualityPeriodInput.parse(input))
  .handler(async ({ data, context }): Promise<SourceCounts> => {
    const { start, end } = weatherBounds(data.granularity, data.date);
    const { data: counts, error } = await context.supabase.rpc('quality_source_counts', { ...(start ? { p_start: start } : {}), ...(end ? { p_end: end } : {}) });
    if (error) throw new Error('Não foi possível contar os registros do período.');
    return counts as unknown as SourceCounts;
  });
