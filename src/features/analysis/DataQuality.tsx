import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DatePeriodSelector, type DateGranularity } from '@/components/DatePeriodSelector';
import { weatherMetadataOptions } from '@/lib/weather-queries';
import { Page, Card, SectionHeader } from '@/components/geraif';

import { WeatherIntegrity } from './WeatherIntegrity';
import { InverterCoverage } from './InverterCoverage';
import { AcVariablesIntegrity } from './AcVariablesIntegrity';
import { GapsOutliers } from './GapsOutliers';
import { getSourceCounts, getInverterMetadata } from '@/lib/inverter.functions';

export default function DataQuality() {
  const [granularity, setGranularity] = useState<DateGranularity>('month');
  const [picked, setPicked] = useState('');
  const meta = useQuery(weatherMetadataOptions);
  const invMeta = useQuery({ queryKey: ['inverter-meta'], queryFn: () => getInverterMetadata(), staleTime: 300000 });
  const date = picked || invMeta.data?.defaultDate || meta.data?.defaultDate || '';

  return (
    <Page>
      <div className="flex flex-wrap items-end justify-end gap-3">
        {date && <DatePeriodSelector granularity={granularity} date={date} onGranularityChange={setGranularity} onDateChange={setPicked} />}
      </div>

      <WeatherIntegrity granularity={granularity} date={date} />
      <InverterCoverage granularity={granularity} date={date} lastDate={invMeta.data?.defaultDate ?? null} />
      <AcVariablesIntegrity granularity={granularity} date={date} />
      <GapsOutliers granularity={granularity} date={date}>
        <SourceRecords granularity={granularity} date={date} />
      </GapsOutliers>
    </Page>
  );
}

const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '—');

/** Registros realmente guardados por origem de dados. */
function SourceRecords({ granularity, date }: { granularity: DateGranularity; date: string }) {
  const q = useQuery({ queryKey: ['source-counts', granularity, date], queryFn: () => getSourceCounts({ data: { granularity, date } }), enabled: Boolean(date), staleTime: 300000 });
  const d = q.data;
  const rows = d ? [
    { source: 'Estação Meteorológica', variables: 'GHI, Temperatura, Vento, Umidade, Chuva', records: d.weather, range: `${fmtDate(d.weatherFirst)} a ${fmtDate(d.weatherLast)}` },
    { source: 'Inversores — lado AC', variables: 'Potência ativa, correntes de fase, temperatura', records: d.ac, range: `${fmtDate(d.invFirst)} a ${fmtDate(d.invLast)}` },
    { source: 'Inversores — lado DC', variables: 'MPPT e Strings PV (tensão, corrente, potência)', records: d.dc, range: `${fmtDate(d.dcFirst)} a ${fmtDate(d.dcLast)}` },
    { source: 'Geração diária', variables: 'Energia diária por inversor', records: d.daily, range: d.dailyFirst && d.dailyLast ? `${d.dailyFirst.split('-').reverse().join('/')} a ${d.dailyLast.split('-').reverse().join('/')}` : 'Sem registros no período' },
  ] : [];
  return (
    <Card className="p-5">
      <SectionHeader className="mb-4">Registros por Origem</SectionHeader>
      {!d ? <div className="text-[12px] text-muted-foreground">{q.isError ? 'Não foi possível consultar.' : 'Carregando…'}</div> : (
        <div className="grid min-w-0 grid-cols-2 gap-3">
          {rows.map(r => (
            <div key={r.source} className="rounded-lg bg-secondary p-3">
              <div className="text-[13px] font-medium text-foreground">{r.source}</div>
              <div className="text-[11px] text-muted-foreground">{r.variables}</div>
              <div className="mt-2 font-mono text-[18px] text-data">{r.records.toLocaleString('pt-BR')}</div>
              <div className="text-[11px] text-muted-foreground">registros · {r.records > 0 ? r.range : 'Sem registros no período'}</div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
