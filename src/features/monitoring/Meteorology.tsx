import { useMemo, useState } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { getRouteApi } from '@tanstack/react-router';
import { RefreshCw, ChevronDown } from 'lucide-react';
import { DatePeriodSelector } from '@/components/DatePeriodSelector';
import { WeatherForecast } from '@/components/WeatherForecast';
import { MetricCard, Page, InfoTip } from '@/components/geraif';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { WEATHER_METRICS, metricColumn, formatWeather, weatherLocal, weatherChartRows, weatherBuckets, DAYLIGHT_KEYS, type WeatherSearch, type WeatherPoint } from '@/lib/weather-data';
import { weatherMetadataOptions, weatherPeriodOptions } from '@/lib/weather-queries';
import { WeatherChart, type WeatherSeriesView } from './WeatherChart';
import { WindDirection } from './WindRose';
import { IrradiationCard, SensorQualityCard, PyranometerAgreementCard, ClearnessCard } from './WeatherInsights';
import { metricDescriptions } from '@/lib/metric-descriptions';

const route = getRouteApi('/_authenticated/monitoramento/meteorologia');
const RESOLUTION = { day: 'Leituras de 15 minutos', week: 'Média diária', month: 'Média diária', year: 'Média mensal', all: 'Média anual' } as const;

export default function Meteorology() {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const { data: metadata, refetch: refreshMetadata } = useSuspenseQuery(weatherMetadataOptions);
  const effective = { ...search, date: search.date || metadata.defaultDate };
  const station = metadata.station ?? 'EMA_SER_01';
  const { data, refetch, isFetching } = useSuspenseQuery(weatherPeriodOptions(effective, station));
  const [view, setView] = useState<WeatherSeriesView>({ avg: true, inst: false, extremes: false });
  const [inspected, setInspected] = useState('ghi');
  const [showAll, setShowAll] = useState(false);
  const bars = effective.granularity !== 'day';
  const lastYear = metadata.last ? Number(metadata.last.slice(0, 4)) : new Date().getFullYear();
  const rows = useMemo<WeatherPoint[]>(() => effective.granularity === 'day'
    ? weatherChartRows(data.rows).map(r => ({ ...r, x: weatherLocal(r.reading_at, true), label: weatherLocal(r.reading_at) }))
    : weatherBuckets(effective.granularity, effective.date, data.series, lastYear), [data, effective.granularity, effective.date, lastYear]);
  const change = (patch: Partial<WeatherSearch>) => navigate({ search: { ...effective, ...patch } });
  const choose = (...keys: string[]) => WEATHER_METRICS.filter(m => keys.includes(m.key));
  const metrics = showAll ? WEATHER_METRICS : WEATHER_METRICS.filter(m => !m.secondary);
  const options = [{ key: 'ghi', label: 'Irradiância global (2 sensores)' }, ...WEATHER_METRICS.map(m => ({ key: m.key, label: m.label }))];
  const selectedMetrics = inspected === 'ghi' ? choose('ghi_pyra', 'ghi_net') : WEATHER_METRICS.filter(m => m.key === inspected);
  const selectedLabel = options.find(o => o.key === inspected)?.label ?? '';
  const shown: WeatherSeriesView = bars && view.avg && view.extremes ? { ...view, extremes: false } : view;
  const toggle = (key: keyof WeatherSeriesView, label: string) => <label className="flex cursor-pointer items-center gap-2"><Checkbox className="weather-series-toggle rounded-full" checked={shown[key]} onCheckedChange={v => setView(s => {
    const next = { ...(bars && s.avg && s.extremes ? { ...s, extremes: false } : s), [key]: v === true };
    if (bars && v === true && key === 'avg') next.extremes = false;
    if (bars && v === true && key === 'extremes') next.avg = false;
    return next;
  })}/>{label}</label>;
  return <Page>
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><p className="text-xs text-muted-foreground">Última leitura registrada: {metadata.last ? weatherLocal(metadata.last) : 'Sem leituras'} · Brasília</p><div className="mt-3"><WeatherForecast date={effective.granularity === 'day' ? effective.date : undefined}/></div></div>
      <div className="flex flex-col items-end gap-2"><div className="flex items-end gap-2"><DatePeriodSelector {...effective} onGranularityChange={granularity => change({ granularity })} onDateChange={date => change({ date })}/><Button size="icon" variant="outline" aria-label="Atualizar leituras" title="Atualizar leituras" disabled={isFetching} onClick={() => { void refreshMetadata(); void refetch(); }}><RefreshCw className={isFetching ? 'animate-spin' : ''}/></Button></div></div>
    </div>
    {data.summary.count === 0 ? <div role="status" className="border-y border-border py-16 text-center"><h2 className="font-display text-lg">Sem leituras neste período</h2><p className="mt-2 text-sm text-muted-foreground">Primeiro registro disponível: {metadata.first ? weatherLocal(metadata.first) : '—'}.</p></div> : <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(m => {
        const stat = data.summary.stats[metricColumn(m)];
        const min = data.summary.stats[`${m.key}_min`]?.min;
        const max = data.summary.stats[`${m.key}_max`]?.max;
        const base = metricDescriptions[m.key] ? `${metricDescriptions[m.key]} ` : '';
        return <MetricCard key={m.key} label={m.label} value={m.circular && stat?.mean != null ? <>{formatWeather(stat.mean, 0)}° · <WindDirection deg={stat.mean}/></> : formatWeather(m.cumulative ? stat?.sum : stat?.mean)} unit={m.circular ? '' : m.unit} color={m.color} tooltip={m.cumulative ? `${base}Soma registrada no período, com ${(stat?.valid ?? 0).toLocaleString('pt-BR')} valores válidos.` : `${base}${DAYLIGHT_KEYS.includes(m.key) ? 'Considera apenas leituras com sol (acima de 5 W/m²). ' : ''}${m.circular ? 'Média circular' : 'Média'} no período, com ${(stat?.valid ?? 0).toLocaleString('pt-BR')} valores válidos de ${data.summary.count.toLocaleString('pt-BR')} leituras.`} sub={m.cumulative ? 'Total acumulado' : m.circular ? 'Média circular do período' : DAYLIGHT_KEYS.includes(m.key) ? `Média diurna · mín. ${formatWeather(min)} / máx. ${formatWeather(max)}` : m.single ? 'Média do período' : `Média · mín. ${formatWeather(min)} / máx. ${formatWeather(max)}`}/>;
      })}</div>
      <button type="button" onClick={() => setShowAll(v => !v)} aria-expanded={showAll} className="mx-auto flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">{showAll ? 'Mostrar menos variáveis' : 'Mostrar mais variáveis'}<ChevronDown className={`h-4 w-4 transition-transform ${showAll ? 'rotate-180' : ''}`}/></button>
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground"><div className="flex flex-wrap items-center gap-3"><Select value={inspected} onValueChange={setInspected}><SelectTrigger className="control-surface w-full sm:w-80 text-foreground" aria-label="Variável do gráfico"><SelectValue/></SelectTrigger><SelectContent>{options.map(o => <SelectItem key={o.key} value={o.key}>{o.label}</SelectItem>)}</SelectContent></Select><span className="flex items-center text-xs text-muted-foreground"><span className="mr-1 font-mono text-foreground">{data.summary.count.toLocaleString('pt-BR')}</span> leituras no período<InfoTip text="Total de registros de 15 minutos recebidos da estação no período selecionado (um dia completo tem 96). As médias usam apenas valores válidos; zero é válido e ausentes são excluídos."/></span></div><div className="flex flex-wrap gap-5">{toggle('avg', 'Méd.')}{!bars && toggle('inst', 'Inst.')}{toggle('extremes', 'Faixa Mín. / Máx.')}</div></div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3"><div className="min-w-0 xl:col-span-2">{selectedMetrics.length > 0 && <WeatherChart key={inspected} title={selectedLabel} metrics={selectedMetrics} rows={rows} view={shown} bars={bars} extra={inspected === 'ghi' ? <><span className="flex items-center text-xs text-muted-foreground">Comparação GHI · diferença média <strong className="ml-1 font-mono text-foreground">{formatWeather(data.summary.sensorMae)} W/m²</strong><InfoTip text="Diferença média entre os dois sensores de irradiância (LPPYRA02 e LPNET14) nos mesmos horários. Valores altos podem indicar sujeira, sombreamento ou descalibração em um dos sensores."/></span><span className="flex items-center text-xs text-muted-foreground">Horários comparados <span className="ml-1 font-mono text-foreground">{data.summary.sensorPairs.toLocaleString('pt-BR')}</span><InfoTip text="Quantidade de leituras em que os dois sensores tinham valor ao mesmo tempo e puderam ser comparados."/></span></> : undefined}/>}</div><IrradiationCard search={effective} station={station}/></div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3"><SensorQualityCard search={effective} station={station}/><PyranometerAgreementCard search={effective} station={station} dayRows={effective.granularity === 'day' ? rows : undefined}/><ClearnessCard search={effective} station={station} dayRows={effective.granularity === 'day' ? rows : undefined}/></div>
    </>}
  </Page>;
}
