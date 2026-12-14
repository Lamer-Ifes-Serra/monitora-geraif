import { hourTicks } from '@/lib/date-format';
import { DatePeriodSelector, periodRange, type DateGranularity } from '@/components/DatePeriodSelector';
import { useDcPeriodCards } from './ElectricalPeriodInsights';
import { metricDescriptions } from '@/lib/metric-descriptions';
import { getHistorySeries } from '@/data/history';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { ResponsiveContainer } from '@/components/ExpandableChart';
import { INV_STATUS, getDayData } from '@/data/simulatedData';
import { Page, Card, SectionHeader, TabBar, InfoTip } from '@/components/geraif';
import { ChartTooltip } from '@/components/ChartTooltip';
import { usePlantRealDay, INV_NOMINAL } from '@/lib/plant-real';
import { VoltCurrentCard, VdcRangeCard, CurrentIrradianceCard, DcYieldCard, AcVoltageCard, FrequencyCard, PhaseBalanceCard, LoadingCard, type ElecRow } from './ElectricalInsights';



export default function ElectricalMeasurements() {
  const [selectedInv, setSelectedInv] = useState('usina');
  const [tab, setTab] = useState('dc');
  const [granularity, setGranularity] = useState<DateGranularity>('day');
  const [date, setDate] = useState('2026-10-21');
  const dayData = useMemo(() => getHistorySeries(granularity, date), [granularity, date]);

  const plant = selectedInv === 'usina';
  const range = periodRange(granularity, date);
  const periodCards = useDcPeriodCards({ start: range.start, end: range.end, selected: selectedInv, enabled: granularity !== 'day' });
  const sum = (key: 'pac' | 'pdc' | 'idc' | 'iac') => INV_STATUS.reduce((s, i) => s + i[key], 0);
  const real = usePlantRealDay(date, granularity === 'day');
  const realView = useMemo(() => {
    if (!real) return null;
    const ids = selectedInv === 'usina' ? ['INV01', 'INV02', 'INV03', 'INV04'] : [selectedInv];
    const add = (a: number | null, b: number | null | undefined) => b == null ? a : (a ?? 0) + b;
    const rows = real.series.map(p => {
      let pac: number | null = null, pdc: number | null = null, idc: number | null = null, iac: number | null = null, q: number | null = null;
      const vdcs: number[] = [], temps: number[] = [];
      for (const id of ids) { const s = p.inv[id]; if (!s) continue; pac = add(pac, s.pac); pdc = add(pdc, s.pdc); idc = add(idc, s.idc); iac = add(iac, s.iac); q = add(q, s.q); if (s.vdc != null) vdcs.push(s.vdc); if (s.temp != null) temps.push(s.temp); }
      return { time: p.time, pac, pdc, idc, iac, q, vdc: vdcs.length ? vdcs.reduce((a, b) => a + b, 0) / vdcs.length : null, temp: temps.length ? Math.max(...temps) : null };
    });
    const peak = rows.reduce((b, r) => (r.pac ?? -1) > (b?.pac ?? -1) ? r : b, rows[0]);
    const ghiAt = new Map((real.weather ?? []).map(w => [w.time, w.ghi]));
    const elec: ElecRow[] = rows.map(r => ({ ...r, ghi: ghiAt.get(r.time) ?? null }));
    const peaks = ['INV01', 'INV02', 'INV03', 'INV04'].map(id => {
      let e = 0;
      for (const p of real.series) { const v = p.inv[id]?.pdc; if (v != null && v > 0) e += v * 0.25; }
      const kwp = INV_NOMINAL[id] ?? 35;
      return { id, energy: e, kwp, yield: e / kwp };
    });
    return { rows, peak, elec, peaks };
  }, [real, selectedInv]);
  const nominal = selectedInv === 'usina' ? Object.values(INV_NOMINAL).reduce((a, b) => a + b, 0) : INV_NOMINAL[selectedInv] ?? 35;
  const r0 = realView?.peak;
  const sim = plant ? { pac: sum('pac'), pdc: sum('pdc'), idc: sum('idc'), iac: sum('iac'), vdc: null as number | null, vac: null as number | null, freq: null as number | null, isol: 'Sem medidor geral', tempC: Math.max(...INV_STATUS.map(i => i.tempC)), q: null as number | null } : (() => { const f = INV_STATUS.find(i => i.id === selectedInv); return f ? { ...f, vdc: f.vdc as number | null, vac: f.vac as number | null, freq: f.freq as number | null, q: null as number | null } : undefined; })();
  const inv = r0 ? { pac: r0.pac ?? 0, pdc: r0.pdc ?? 0, idc: r0.idc ?? 0, iac: r0.iac ?? 0, vdc: r0.vdc === null ? null : Math.round(r0.vdc), vac: null as number | null, freq: null as number | null, isol: '—', tempC: r0.temp ?? 0, q: r0.q } : sim;
  if (!inv) return null;
  const index = INV_STATUS.findIndex(i => i.id === selectedInv);
  const powerKey = (['inv1Pac', 'inv2Pac', 'inv3Pac', 'inv4Pac'] as const)[index];
  const ratio = inv.pac ? inv.pdc / inv.pac : 1;
  const chartData = realView ? realView.rows : dayData.map(d => {
    const pac = plant ? d.inv1Pac + d.inv2Pac + d.inv3Pac + d.inv4Pac : powerKey ? d[powerKey] : 0;
    return { ...d, pac, pdc: plant ? d.pdc : pac * ratio };
  });
  const sApp = r0 && inv.q != null ? Math.hypot(inv.pac, inv.q) : null;
  const name = (plant ? 'Usina' : selectedInv) + (r0 ? ` · pico às ${r0.time}` : '');

  return (
    <Page>
      <div className="flex flex-wrap items-end gap-2">
        <TabBar
          tabs={[{ id: 'usina', label: 'Usina' }, ...INV_STATUS.map(i => ({ id: i.id, label: i.id }))]}
          active={selectedInv} onChange={setSelectedInv}
        />
        <TabBar
          tabs={[{ id: 'dc', label: 'DC' }, { id: 'ac', label: 'AC' }]}
          active={tab} onChange={setTab}
        />
        <div className="ml-auto">
          <DatePeriodSelector granularity={granularity} date={date} onGranularityChange={setGranularity} onDateChange={setDate} />
        </div>
      </div>
      {/* DC measurements */}
      {tab === 'dc' && (
        <>
          {granularity !== 'day' ? periodCards.top : <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { l: 'Tensão DC (VDC)', v: inv.vdc === null ? "—" : `${inv.vdc} V`, color: 'text-irr' },
              { l: 'Corrente DC (IDC)', v: `${inv.idc.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} A`, color: 'text-data' },
              { l: 'Potência DC (PDC)', v: `${inv.pdc.toFixed(1)} kW`, color: 'text-gen' },
              { l: 'Resistência Isol.', v: inv.isol, color: 'text-gen' },
            ].map(item => (
              <div key={item.l} className="bg-card border border-border rounded-lg px-4 py-3">
                <div className="text-[11px] text-muted-foreground uppercase mb-1 flex items-start justify-between gap-1"><span>{item.l}</span><InfoTip text={metricDescriptions[item.l] ?? item.l}/></div>
                <div className={`break-words font-mono font-medium text-lg ${item.color}`}>{item.v}</div>
              </div>
            ))}
          </div>}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <Card className="p-5 min-w-0 xl:col-span-2">
            <SectionHeader>Potência DC — {name}</SectionHeader>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart syncId="elec" data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} ticks={hourTicks(chartData as Record<string, unknown>[])} interval={0} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} unit=" kW" />
                <Tooltip content={<ChartTooltip formatter={(v: number) => [`${v.toFixed(2)} kW`, 'Potência DC']} />} />
                <Line isAnimationActive={false} type="monotone" dataKey="pdc" stroke="var(--irr)" strokeWidth={1.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </Card>
          {granularity === 'day' ? <VoltCurrentCard rows={realView?.elec ?? null} /> : periodCards.side}
          </div>
          {granularity === 'day' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <VdcRangeCard rows={realView?.elec ?? null} />
            <CurrentIrradianceCard rows={realView?.elec ?? null} />
            <DcYieldCard peaks={realView?.peaks ?? null} selected={plant ? null : selectedInv} />
          </div>) : periodCards.bottom}
        </>
      )}

      {/* AC measurements */}
      {tab === 'ac' && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { l: 'Tensão AC (VAC)', v: inv.vac === null ? "—" : `${inv.vac} V`, color: 'text-irr' },
              { l: 'Corrente AC (IAC)', v: `${inv.iac.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} A`, color: 'text-data' },
              { l: 'Potência Ativa (PAC)', v: `${inv.pac.toFixed(1)} kW`, color: 'text-gen' },
              { l: 'Pot. Reativa (Q)', v: r0 ? (inv.q == null ? '—' : `${inv.q.toFixed(1)} kVAr`) : `${(inv.pac * 0.08).toFixed(1)} kVAr`, color: 'text-purple' },
              { l: 'Pot. Aparente (S)', v: r0 ? (sApp == null ? '—' : `${sApp.toFixed(1)} kVA`) : `${(inv.pac * 1.003).toFixed(1)} kVA`, color: 'text-foreground/85' },
              { l: 'Fator de Potência', v: r0 ? (sApp ? (inv.pac / sApp).toFixed(3) : '—') : '0.997 ind', color: 'text-data' },
            ].map(item => (
              <div key={item.l} className="bg-card border border-border rounded-lg px-4 py-3">
                <div className="text-[11px] text-muted-foreground uppercase mb-1 flex items-start justify-between gap-1"><span>{item.l}</span><InfoTip text={metricDescriptions[item.l] ?? item.l}/></div>
                <div className={`break-words font-mono font-medium text-lg ${item.color}`}>{item.v}</div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <Card className="p-5 min-w-0 xl:col-span-2">
              <SectionHeader>Potência AC e DC — {name}</SectionHeader>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart syncId="elec" data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} ticks={hourTicks(chartData as Record<string, unknown>[])} interval={0} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} tickLine={false} axisLine={false} unit=" kW" />
                  <Tooltip content={<ChartTooltip formatter={(v: number, n: string) => [typeof v === "number" ? v.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) : v, n]} />} />
                  <Line isAnimationActive={false} type="monotone" dataKey="pac" stroke="var(--gen)" strokeWidth={1.5} dot={false} name="AC" />
                  <Line isAnimationActive={false} type="monotone" dataKey="pdc" stroke="var(--irr)" strokeWidth={1.5} dot={false} name="DC" strokeDasharray="4 2" />
                </LineChart>
              </ResponsiveContainer>
            </Card>
            <AcVoltageCard />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <FrequencyCard />
            <PhaseBalanceCard />
            <LoadingCard rows={realView?.elec ?? null} nominal={nominal} />
          </div>
        </>
      )}

    </Page>
  );
}
