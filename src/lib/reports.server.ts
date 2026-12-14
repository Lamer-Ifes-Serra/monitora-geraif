import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import type { DateGranularity } from '@/components/DatePeriodSelector';
import { weatherBounds, localDate } from '@/lib/weather-data';
import { average15 } from '@/lib/inverter.functions';
import { expectedPower, PLANT_KWP } from '@/lib/plant-real';
import { A4_TARIFF } from '@/lib/financial';
import type { ReportColumn, ReportData, ReportType, ReportValue } from '@/lib/reports';
import { extraWeatherColumns, extraWeatherValues } from '@/lib/report-weather';
import { gapReportColumns, gapReportRows, type ReportGap } from '@/lib/report-gaps';

type Sb = SupabaseClient<Database>;
type Row = Record<string, ReportValue>;
const INV = ['INV01', 'INV02', 'INV03', 'INV04'] as const;
const STATION = 'EMA_SER_01';
const num = (v: unknown) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const r = (v: number | null, d = 2) => (v === null || !Number.isFinite(v) ? null : Math.round(v * 10 ** d) / 10 ** d);
const hhmm = (iso: string) => new Date(Date.parse(iso) - 3 * 3600000).toISOString().slice(11, 16);
const br = (day: string) => day.length === 7 ? `${day.slice(5, 7)}/${day.slice(0, 4)}` : `${day.slice(8, 10)}/${day.slice(5, 7)}/${day.slice(0, 4)}`;
const fmt = (v: number | null, d = 1, unit = '') => (v === null || !Number.isFinite(v) ? '—' : `${v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d })}${unit ? ` ${unit}` : ''}`);
const sum = (xs: (number | null)[]) => xs.reduce<number>((a, b) => a + (b ?? 0), 0);
const mean = (xs: (number | null)[]) => { const v = xs.filter((x): x is number => x !== null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const rpc = (sb: Sb, fn: string, args: Record<string, unknown>) => (sb.rpc as any)(fn, args) as Promise<{ data: any; error: unknown }>;

function bounds(g: DateGranularity, date: string) {
  const b = weatherBounds(g, date);
  const from = b.start ?? '2022-01-01T03:00:00Z';
  const to = b.end ?? new Date(Date.now() + 86400000).toISOString();
  return { from, to, firstDay: localDate(from), lastDay: localDate(new Date(Date.parse(to) - 1000).toISOString()), args: { ...(b.start ? { p_start: b.start } : {}), ...(b.end ? { p_end: b.end } : {}) } };
}

async function paged<T>(q: (from: number) => PromiseLike<{ data: T[] | null; error: unknown }>, max = 60000): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < max; from += 1000) {
    const { data, error } = await q(from);
    if (error) throw new Error('Não foi possível consultar os dados do relatório.');
    out.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

const weather15 = (sb: Sb, from: string, to: string) => paged(f => sb.from('weather_readings')
  .select('reading_at,ghi_pyra_avg,ghi_net_avg,air_temp_avg,ntc_temp_avg,humidity_avg,wind_speed_avg,wind_dir_avg,precipitation,pressure_avg,internal_temp,reflected_avg,ir_avg,spf_avg,net_rad_avg,soil_temp_avg,soil_moisture_avg')
  .eq('station', STATION).eq('frequency', '15m').gte('reading_at', from).lt('reading_at', to).order('reading_at').range(f, f + 999));

const acDay = async (sb: Sb, from: string, to: string) => average15(await paged(f => sb.from('inverter_readings')
  .select('inverter_id,reading_at,active_power_kw,current_a,current_b,current_c,internal_temp')
  .in('inverter_id', [...INV]).gte('reading_at', from).lt('reading_at', to).order('reading_at').order('inverter_id').range(f, f + 999)),
  x => x.inverter_id, ['active_power_kw', 'current_a', 'current_b', 'current_c', 'internal_temp']);

async function dailyEnergy(sb: Sb, firstDay: string, lastDay: string) {
  const rows = await paged(f => sb.from('inverter_daily').select('inverter_id,day,energy_kwh').gte('day', firstDay).lte('day', lastDay).order('day').range(f, f + 999));
  const by = new Map<string, Record<string, number | null>>();
  for (const x of rows) (by.get(x.day) ?? by.set(x.day, {}).get(x.day)!)[x.inverter_id] = num(x.energy_kwh);
  return by;
}

async function availability(sb: Sb, from: string, to: string) {
  const { data, error } = await rpc(sb, 'inverter_ops_daily', { p_from: from, p_to: to });
  if (error) throw new Error('Não foi possível consultar a disponibilidade.');
  const by = new Map<string, { on: number; sun: number }>();
  for (const x of (data ?? []) as { day: string; on_blocks: number; sun_blocks: number }[]) { const a = by.get(x.day) ?? { on: 0, sun: 0 }; a.on += x.on_blocks; a.sun += x.sun_blocks; by.set(x.day, a); }
  return by;
}

async function dailyIrradiation(sb: Sb, args: Record<string, unknown>) {
  const { data, error } = await rpc(sb, 'weather_daily_quality', { ...args, p_station: STATION });
  if (error) throw new Error('Não foi possível consultar a irradiação diária.');
  return new Map(((data ?? []) as { day: string; readings: number; h_pyra: number | null; h_net: number | null }[]).map(x => [x.day, { readings: Number(x.readings), h: num(x.h_pyra), h2: num(x.h_net) }]));
}

const col = (key: string, label: string, digits?: number): ReportColumn => ({ key, label, ...(digits !== undefined ? { digits } : {}) });

async function generation(sb: Sb, g: DateGranularity, date: string) {
  const b = bounds(g, date);
  const [energy, avail, irr] = await Promise.all([dailyEnergy(sb, b.firstDay, b.lastDay), availability(sb, b.from, b.to), dailyIrradiation(sb, b.args)]);
  const plantE = (d: Record<string, number | null>) => d['USINA'] ?? sum(INV.map(i => d[i] ?? null));
  if (g === 'day') {
    const [ac, w] = await Promise.all([acDay(sb, b.from, b.to), weather15(sb, b.from, b.to)]);
    const rows = new Map<string, Row>();
    for (const x of ac) { const t = hhmm(x.reading_at); const row = rows.get(t) ?? rows.set(t, { hora: t }).get(t)!; row[x.inverter_id] = r(num(x.active_power_kw)); }
    for (const x of w) { const t = hhmm(x.reading_at); const row = rows.get(t); if (row) row['ghi'] = r(num(x.ghi_pyra_avg), 1); }
    for (const row of rows.values()) row['total'] = r(sum(INV.map(i => (row[i] as number | null) ?? null)));
    const e = energy.get(date); const E = e ? plantE(e) : null; const H = irr.get(date)?.h ?? null; const a = avail.get(date);
    return { resolution: '15 minutos', summary: summaryGen(E, H, a ? (a.sun ? a.on / a.sun * 100 : null) : null),
      columns: [col('hora', 'Hora'), ...INV.map(i => col(i, `P AC ${i} (kW)`, 2)), col('total', 'P AC usina (kW)', 2), col('ghi', 'GHI LPPYRA02 (W/m²)', 1)],
      rows: [...rows.values()].sort((x, y) => String(x['hora']).localeCompare(String(y['hora']))) };
  }
  const rows: Row[] = [...energy.entries()].map(([day, d]) => {
    const E = plantE(d); const H = irr.get(day)?.h ?? null; const a = avail.get(day); const yf = E / PLANT_KWP;
    return { data: br(day), ...Object.fromEntries(INV.map(i => [i, r(d[i] ?? null)])), usina: r(E), yf: r(yf), h: r(H), pr: H ? r(yf / H * 100, 1) : null,
      disp: a?.sun ? r(a.on / a.sun * 100, 1) : null, receita: r(E * A4_TARIFF) };
  });
  const E = sum(rows.map(x => x['usina'] as number)); const days = [...energy.keys()];
  const H = sum(days.map(d => irr.get(d)?.h ?? null)); const on = sum(days.map(d => avail.get(d)?.on ?? 0)), sun = sum(days.map(d => avail.get(d)?.sun ?? 0));
  return { resolution: 'Diária', summary: summaryGen(rows.length ? E : null, H || null, sun ? on / sun * 100 : null, rows.length),
    columns: [col('data', 'Data'), ...INV.map(i => col(i, `Energia ${i} (kWh)`, 2)), col('usina', 'Energia usina (kWh)', 2), col('yf', 'Yield (kWh/kWp)', 2),
      col('h', 'Irradiação (kWh/m²)', 2), col('pr', 'PR (%)', 1), col('disp', 'Disponibilidade (%)', 1), col('receita', 'Receita estimada (R$)', 2)], rows };
}
function summaryGen(E: number | null, H: number | null, disp: number | null, days?: number) {
  const yf = E === null ? null : E / PLANT_KWP;
  return [
    { label: 'Energia AC', value: E === null ? '—' : E >= 1000 ? fmt(E / 1000, 2, 'MWh') : fmt(E, 2, 'kWh') },
    { label: 'Yield', value: fmt(yf, 2, 'kWh/kWp') },
    { label: 'PR médio', value: yf !== null && H ? fmt(yf / H * 100, 1, '%') : '—' },
    { label: 'Disponibilidade', value: fmt(disp, 1, '%') },
    { label: 'Receita estimada', value: E === null ? '—' : `R$ ${fmt(E * A4_TARIFF, 2)}` },
    ...(days !== undefined ? [{ label: 'Dias com medição', value: String(days) }] : []),
  ];
}

async function electrical(sb: Sb, g: DateGranularity, date: string) {
  const b = bounds(g, date);
  if (g === 'day') {
    const [ac, dcRaw] = await Promise.all([acDay(sb, b.from, b.to), paged(f => sb.from('inverter_dc_readings').select('inverter_id,reading_at,channel,power_kw,voltage_v,current_a')
      .eq('channel_type', 'mppt').gte('reading_at', b.from).lt('reading_at', b.to).order('reading_at').order('inverter_id').order('channel').range(f, f + 999))]);
    const dc = average15(dcRaw, x => `${x.inverter_id}|${x.channel}`, ['power_kw', 'voltage_v', 'current_a']);
    const rows = new Map<string, Row>(); const volts = new Map<Row, number[]>();
    const key = (id: string, iso: string) => { const t = hhmm(iso); const k = `${t}|${id}`; let row = rows.get(k); if (!row) { row = { hora: t, inversor: id }; rows.set(k, row); volts.set(row, []); } return row; };
    for (const x of ac) { const row = key(x.inverter_id, x.reading_at); row['pac'] = r(num(x.active_power_kw)); row['iac'] = r(mean([num(x.current_a), num(x.current_b), num(x.current_c)])); row['temp'] = r(num(x.internal_temp), 1); }
    for (const x of dc) { const row = key(x.inverter_id, x.reading_at); const p = num(x.power_kw), i = num(x.current_a), v = num(x.voltage_v);
      if (p !== null) row['pdc'] = r(((row['pdc'] as number | null) ?? 0) + p); if (i !== null) row['idc'] = r(((row['idc'] as number | null) ?? 0) + i); if (v !== null && v > 0) volts.get(row)!.push(v); }
    const out: Row[] = [...rows.values()].map((row): Row => {
      const pac = row['pac'] as number | null, pdc = row['pdc'] as number | null;
      return { ...row, vdc: r(mean(volts.get(row) ?? []), 1), rend: pac !== null && pdc ? r(Math.min(100, pac / pdc * 100), 1) : null };
    }).sort((x, y) => `${x['hora']}${x['inversor']}`.localeCompare(`${y['hora']}${y['inversor']}`));
    const pacs = out.map(x => x['pac'] as number | null), pdcs = out.map(x => x['pdc'] as number | null);
    return { resolution: '15 minutos', summary: [
      { label: 'Pico P AC (inversor)', value: fmt(Math.max(0, ...pacs.map(v => v ?? 0)), 2, 'kW') },
      { label: 'Pico P DC (inversor)', value: fmt(Math.max(0, ...pdcs.map(v => v ?? 0)), 2, 'kW') },
      { label: 'Rendimento DC/AC', value: sum(pdcs) ? fmt(sum(pacs) / sum(pdcs) * 100, 1, '%') : '—' },
      { label: 'Temp. interna máx.', value: fmt(Math.max(...out.map(x => (x['temp'] as number | null) ?? -Infinity)), 1, '°C') },
    ], columns: [col('hora', 'Hora'), col('inversor', 'Inversor'), col('pac', 'P AC (kW)', 2), col('pdc', 'P DC (kW)', 2), col('rend', 'Rendimento (%)', 1),
      col('vdc', 'V DC média (V)', 1), col('idc', 'I DC total (A)', 2), col('iac', 'I AC média (A)', 2), col('temp', 'Temp. interna (°C)', 1)], rows: out };
  }
  const { data, error } = await rpc(sb, 'inverter_dc_elec_daily', { p_from: b.from, p_to: b.to });
  if (error) throw new Error('Não foi possível consultar as medições elétricas.');
  const rows: Row[] = ((data ?? []) as { day: string; inverter_id: string; energy: number; op_blocks: number; v_avg: number; v_min: number; v_max: number; i_avg: number; i_max: number }[])
    .sort((x, y) => `${x.day}${x.inverter_id}`.localeCompare(`${y.day}${y.inverter_id}`))
    .map(x => ({ data: br(x.day), inversor: x.inverter_id, edc: r(num(x.energy)), horas: r(num(x.op_blocks)! * 0.25, 2), vavg: r(num(x.v_avg), 1), vmin: r(num(x.v_min), 1), vmax: r(num(x.v_max), 1), iavg: r(num(x.i_avg), 2), imax: r(num(x.i_max), 2) }));
  return { resolution: 'Diária por inversor', summary: [
    { label: 'Energia DC', value: fmt(sum(rows.map(x => x['edc'] as number | null)), 2, 'kWh') },
    { label: 'Horas de operação', value: fmt(sum(rows.map(x => x['horas'] as number | null)), 1, 'h') },
    { label: 'V DC média', value: fmt(mean(rows.map(x => x['vavg'] as number | null)), 1, 'V') },
    { label: 'I DC máxima', value: fmt(Math.max(0, ...rows.map(x => (x['imax'] as number | null) ?? 0)), 2, 'A') },
  ], columns: [col('data', 'Data'), col('inversor', 'Inversor'), col('edc', 'Energia DC (kWh)', 2), col('horas', 'Horas de operação (h)', 2), col('vavg', 'V DC média (V)', 1),
    col('vmin', 'V DC mín. (V)', 1), col('vmax', 'V DC máx. (V)', 1), col('iavg', 'I DC média (A)', 2), col('imax', 'I DC máx. (A)', 2)], rows };
}

async function meteorology(sb: Sb, g: DateGranularity, date: string) {
  const b = bounds(g, date);
  if (g === 'day') {
    const w = await weather15(sb, b.from, b.to);
    const rows: Row[] = w.map(x => ({ hora: hhmm(x.reading_at), ghi: r(num(x.ghi_pyra_avg), 1), ghi2: r(num(x.ghi_net_avg), 1), tamb: r(num(x.air_temp_avg), 1), tmod: r(num(x.ntc_temp_avg), 1),
      ur: r(num(x.humidity_avg), 1), vento: r(num(x.wind_speed_avg), 2), rumo: r(num(x.wind_dir_avg), 0), chuva: r(num(x.precipitation), 2), ...extraWeatherValues(x) }));
    const irr = await dailyIrradiation(sb, b.args); const d = irr.get(date);
    return { resolution: '15 minutos', summary: metSummary(d?.h ?? null, d?.h2 ?? null, rows), columns: metColumns('hora', 'Hora', false), rows };
  }
  const bucket = g === 'year' || g === 'all' ? 'month' : 'day';
  const [{ data, error }, irr] = await Promise.all([rpc(sb, 'weather_period_series', { p_bucket: bucket, ...b.args, p_station: STATION }), dailyIrradiation(sb, b.args)]);
  if (error) throw new Error('Não foi possível consultar a série meteorológica.');
  const hBy = new Map<string, { h: number; h2: number }>();
  for (const [day, v] of irr) { const k = bucket === 'month' ? `${day.slice(0, 7)}-01` : day; const a = hBy.get(k) ?? { h: 0, h2: 0 }; a.h += v.h ?? 0; a.h2 += v.h2 ?? 0; hBy.set(k, a); }
  const rows: Row[] = ((data ?? []) as Record<string, unknown>[]).map(x => {
    const k = String(x['bucket']); const h = hBy.get(k);
    return { data: br(bucket === 'month' ? k.slice(0, 7) : k), h: r(h?.h ?? null), h2: r(h?.h2 ?? null), tamb: r(num(x['air_temp_avg']), 1), tmin: r(num(x['air_temp_min']), 1), tmax: r(num(x['air_temp_max']), 1),
      tmod: r(num(x['ntc_temp_avg']), 1), ur: r(num(x['humidity_avg']), 1), vento: r(num(x['wind_speed_avg']), 2), vmax: r(num(x['wind_speed_max']), 2), rumo: r(num(x['wind_dir_avg']), 0),
      chuva: r((num(x['precipitation']) ?? 0) * (num(x['count']) ?? 0), 1), ...extraWeatherValues(x) };
  });
  return { resolution: bucket === 'month' ? 'Mensal' : 'Diária', summary: metSummary(sum(rows.map(x => x['h'] as number | null)) || null, sum(rows.map(x => x['h2'] as number | null)) || null, rows), columns: metColumns('data', bucket === 'month' ? 'Mês' : 'Data', true), rows };
}
function metColumns(k: string, l: string, period: boolean) {
  return [col(k, l), ...(period ? [col('h', 'Irradiação LPPYRA02 (kWh/m²)', 2), col('h2', 'Irradiação LPNET14 (kWh/m²)', 2)] : [col('ghi', 'GHI LPPYRA02 (W/m²)', 1), col('ghi2', 'GHI LPNET14 (W/m²)', 1)]),
    col('tamb', 'Temp. ar média (°C)', 1), ...(period ? [col('tmin', 'Temp. ar mín. (°C)', 1), col('tmax', 'Temp. ar máx. (°C)', 1)] : []), col('tmod', 'Temp. NTC (°C)', 1), col('ur', 'Umidade (%)', 1),
    col('vento', 'Vento médio (m/s)', 2), ...(period ? [col('vmax', 'Rajada máx. (m/s)', 2)] : []), col('rumo', 'Rumo médio (°)', 0), col('chuva', 'Precipitação (mm)', period ? 1 : 2), ...extraWeatherColumns()];
}
function metSummary(h: number | null, h2: number | null, rows: Row[]) {
  return [
    { label: 'Irradiação LPPYRA02', value: fmt(h, 2, 'kWh/m²') },
    { label: 'Irradiação LPNET14', value: fmt(h2, 2, 'kWh/m²') },
    { label: 'Temp. ar média', value: fmt(mean(rows.map(x => x['tamb'] as number | null)), 1, '°C') },
    { label: 'Precipitação', value: fmt(sum(rows.map(x => x['chuva'] as number | null)), 1, 'mm') },
  ];
}

async function efficiency(sb: Sb, g: DateGranularity, date: string) {
  const b = bounds(g, date);
  const energy = await dailyEnergy(sb, b.firstDay, b.lastDay);
  const days = [...energy.keys()].sort();
  if (!days.length) return { resolution: g === 'day' ? '15 minutos' : 'Diária', summary: effSummary(0, 0), columns: [col('x', 'Sem medição de inversores no período')], rows: [] };
  const from = `${days[0]}T03:00:00Z`, to = new Date(Date.parse(`${days.at(-1)}T03:00:00Z`) + 86400000).toISOString();
  const w = await weather15(sb, from, to);
  if (g === 'day') {
    const ac = await acDay(sb, b.from, b.to);
    const pac = new Map<string, number>();
    for (const x of ac) { const t = hhmm(x.reading_at); pac.set(t, (pac.get(t) ?? 0) + (num(x.active_power_kw) ?? 0)); }
    const rows: Row[] = w.flatMap(x => { const t = hhmm(x.reading_at); const g1 = num(x.ghi_pyra_avg), ta = num(x.air_temp_avg); const m = pac.get(t);
      if (m === undefined || g1 === null || ta === null) return []; const e = expectedPower(g1, ta);
      return [{ hora: t, medida: r(m), modelada: r(e), residuo: r(m - e), razao: e > 0.5 ? r(m / e * 100, 1) : null }]; });
    const M = sum(rows.map(x => x['medida'] as number)) * 0.25, E = sum(rows.map(x => x['modelada'] as number)) * 0.25;
    return { resolution: '15 minutos', summary: effSummary(M, E), columns: [col('hora', 'Hora'), col('medida', 'P medida (kW)', 2), col('modelada', 'P modelada (kW)', 2), col('residuo', 'Resíduo (kW)', 2), col('razao', 'Medida/modelada (%)', 1)], rows };
  }
  const exp = new Map<string, number>();
  for (const x of w) { const g1 = num(x.ghi_pyra_avg), ta = num(x.air_temp_avg); if (g1 === null || ta === null) continue; const d = localDate(x.reading_at); exp.set(d, (exp.get(d) ?? 0) + expectedPower(g1, ta) * 0.25); }
  const rows: Row[] = days.map(d => { const e = energy.get(d)!; const M = e['USINA'] ?? sum(INV.map(i => e[i] ?? null)); const E = exp.get(d) ?? null;
    return { data: br(d), medida: r(M), esperada: r(E), diferenca: E === null ? null : r(M - E), razao: E ? r(M / E * 100, 1) : null }; });
  return { resolution: 'Diária', summary: effSummary(sum(rows.map(x => x['medida'] as number)), sum(rows.map(x => x['esperada'] as number | null))),
    columns: [col('data', 'Data'), col('medida', 'Energia medida (kWh)', 2), col('esperada', 'Energia esperada (kWh)', 2), col('diferenca', 'Diferença (kWh)', 2), col('razao', 'Medida/esperada (%)', 1)], rows };
}
function effSummary(M: number, E: number) {
  return [
    { label: 'Energia medida', value: fmt(M, 2, 'kWh') },
    { label: 'Energia esperada', value: fmt(E || null, 2, 'kWh') },
    { label: 'Diferença', value: E ? fmt(M - E, 2, 'kWh') : '—' },
    { label: 'Medida/esperada', value: E ? fmt(M / E * 100, 1, '%') : '—' },
  ];
}

async function quality(sb: Sb, g: DateGranularity, date: string) {
  const b = bounds(g, date);
  const [{ data, error }, irr] = await Promise.all([rpc(sb, 'quality_gaps_outliers', b.args), dailyIrradiation(sb, b.args)]);
  if (error) throw new Error('Não foi possível consultar as lacunas.');
  const res = data as { gapCount: number; gapBlocks: number; gaps: ReportGap[]; outliers: { count: number }[] };
  const rows = gapReportRows(res?.gaps ?? []);
  const readings = sum([...irr.values()].map(v => v.readings)); const expected = irr.size * 96;
  return { resolution: 'Todas as durações · base de 15 min', summary: [
    { label: 'Recebimento meteorológico', value: expected ? fmt(readings / expected * 100, 1, '%') : '—' },
    { label: 'Lacunas', value: String(res?.gapCount ?? rows.length) },
    { label: 'Tempo sem dados', value: fmt((res?.gapBlocks ?? 0) * 0.25, 1, 'h') },
    { label: 'Valores suspeitos', value: String(sum((res?.outliers ?? []).map(o => o.count))) },
  ], columns: gapReportColumns, rows };
}

const BUILDERS = { geracao: generation, eletrico: electrical, meteorologia: meteorology, eficiencia: efficiency, qualidade: quality };

export async function buildReport(sb: Sb, type: ReportType, granularity: DateGranularity, date: string): Promise<ReportData> {
  const out = await BUILDERS[type](sb, granularity, date);
  return { type, granularity, date, ...out };
}
