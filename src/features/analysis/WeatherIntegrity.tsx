import { useQuery } from '@tanstack/react-query';
import type { DateGranularity } from '@/components/DatePeriodSelector';
import { Card, SectionHeader } from '@/components/geraif';
import { WEATHER_METRICS, metricColumn, formatWeather, weatherIntegrity } from '@/lib/weather-data';
import { weatherMetadataOptions, weatherPeriodOptions } from '@/lib/weather-queries';

/** Availability of each real weather-station variable in the period chosen at page level. */
export function WeatherIntegrity({ granularity, date }: { granularity: DateGranularity; date: string }) {
  const meta = useQuery(weatherMetadataOptions);
  const period = useQuery({ ...weatherPeriodOptions({ granularity, date, page: 0, tab: 'main' }, meta.data?.station ?? 'EMA_SER_01'), enabled: Boolean(date) });
  const summary = period.data?.summary;
  return <Card className="p-5">
    <SectionHeader>Integridade das variáveis meteorológicas</SectionHeader>
    {!summary ? <p className="text-xs text-muted-foreground" role="status">{period.isError || meta.isError ? 'Não foi possível consultar a estação.' : 'Consultando leituras…'}</p> : summary.count === 0 ? <p className="text-xs text-muted-foreground">Sem leituras neste período.</p> :
      <div className="period-table-scroll"><table className="w-full text-xs"><thead><tr>{['Variável', 'Valores válidos', 'Ausentes', 'Disponibilidade'].map(h => <th key={h} className="border-b border-border px-3 py-3 text-left font-medium text-muted-foreground">{h}</th>)}</tr></thead><tbody>{WEATHER_METRICS.map(m => { const integrity = weatherIntegrity(summary.stats[metricColumn(m)], summary.count); return <tr key={m.key} className="border-b border-border"><td className="px-3 py-2.5">{m.label}</td><td className="px-3 py-2.5 font-mono">{integrity.received.toLocaleString('pt-BR')}</td><td className="px-3 py-2.5 font-mono">{integrity.missing.toLocaleString('pt-BR')}</td><td className={`px-3 py-2.5 font-mono ${integrity.received === summary.count ? 'text-gen' : 'text-alert'}`}>{formatWeather(integrity.availability)}%</td></tr>; })}</tbody></table></div>}
  </Card>;
}
