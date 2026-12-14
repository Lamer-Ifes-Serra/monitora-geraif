import { useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** Cartão de indicador: rótulo, valor e legenda. */
export function MetricSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-card px-4 py-3.5">
      <div className="flex items-center justify-between"><Skeleton className="h-2.5 w-20" /><Skeleton className="size-3.5 rounded-full" /></div>
      <div className="mt-3 flex items-baseline gap-1.5"><Skeleton className="h-6 w-16" /><Skeleton className="h-3 w-7" /></div>
      <Skeleton className="mt-2.5 h-2.5 w-24" />
    </div>
  );
}

const BARS = [38, 52, 46, 64, 72, 58, 80, 88, 76, 92, 70, 84, 62, 74, 55, 66, 48, 60, 42, 50];

/** Quadro de gráfico: título, legenda e barras com eixos. */
export function ChartSkeleton({ className, height = 260 }: { className?: string; height?: number }) {
  return (
    <div className={cn('rounded-xl border border-border bg-card p-4', className)}>
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-2"><Skeleton className="h-3.5 w-44" /><Skeleton className="h-2.5 w-28" /></div>
        <div className="flex gap-2"><Skeleton className="h-6 w-16 rounded-full" /><Skeleton className="h-6 w-16 rounded-full" /></div>
      </div>
      <div className="mt-4 flex gap-3" style={{ height }}>
        <div className="flex flex-col justify-between py-1">{[0, 1, 2, 3, 4].map(i => <Skeleton key={i} className="h-2 w-6" />)}</div>
        <div className="flex flex-1 items-end gap-1.5 border-b border-l border-border/60 pb-px pl-1">
          {BARS.map((h, i) => <Skeleton key={i} className="flex-1 rounded-b-none rounded-t-sm" style={{ height: `${h}%`, animationDelay: `${i * 60}ms` }} />)}
        </div>
      </div>
      <div className="ml-9 mt-2 flex justify-between">{[0, 1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-2 w-8" />)}</div>
    </div>
  );
}

/** Quadro de lista/tabela. */
export function ListSkeleton({ className, rows = 5 }: { className?: string; rows?: number }) {
  return (
    <div className={cn('rounded-xl border border-border bg-card p-4', className)}>
      <Skeleton className="h-3.5 w-40" />
      <div className="mt-4 space-y-3">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-3 border-b border-border/50 pb-3 last:border-0">
            <Skeleton className="size-8 rounded-lg" />
            <div className="flex-1 space-y-1.5"><Skeleton className="h-3 w-2/5" /><Skeleton className="h-2.5 w-1/4" /></div>
            <Skeleton className="h-3.5 w-14" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Tabela: cabeçalho e linhas com colunas. */
export function TableSkeleton({ className, rows = 6, cols = 5 }: { className?: string; rows?: number; cols?: number }) {
  return (
    <div className={cn('rounded-xl border border-border bg-card p-4', className)}>
      <div className="flex items-center justify-between"><Skeleton className="h-3.5 w-44" /><Skeleton className="h-7 w-28 rounded-lg" /></div>
      <div className="mt-4 grid gap-x-4 gap-y-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: cols }, (_, i) => <Skeleton key={`h${i}`} className="h-2.5 w-3/5 bg-primary/15" />)}
        {Array.from({ length: rows * cols }, (_, i) => <Skeleton key={i} className={cn('h-3', i % cols === 0 ? 'w-4/5' : 'w-1/2 justify-self-end')} />)}
      </div>
    </div>
  );
}

/** Grade de células (mapa de calor / integridade por canal). */
export function GridSkeleton({ className, rows = 4, cols = 12 }: { className?: string; rows?: number; cols?: number }) {
  return (
    <div className={cn('rounded-xl border border-border bg-card p-4', className)}>
      <Skeleton className="h-3.5 w-48" />
      <div className="mt-4 space-y-2">
        {Array.from({ length: rows }, (_, r) => (
          <div key={r} className="flex items-center gap-2">
            <Skeleton className="h-3 w-14 shrink-0" />
            <div className="grid flex-1 gap-1.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
              {Array.from({ length: cols }, (_, c) => <Skeleton key={c} className="h-6 rounded" style={{ animationDelay: `${(r + c) * 40}ms` }} />)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Cartão por equipamento (inversor, datalogger). */
export function DeviceSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between"><Skeleton className="h-4 w-20" /><Skeleton className="h-5 w-16 rounded-full" /></div>
      <div className="mt-4 grid grid-cols-2 gap-3">{[0, 1, 2, 3].map(i => <div key={i} className="space-y-1.5"><Skeleton className="h-2.5 w-14" /><Skeleton className="h-4 w-12" /></div>)}</div>
      <Skeleton className="mt-4 h-1.5 w-full rounded-full" />
    </div>
  );
}

const Toolbar = ({ tabs = 0 }: { tabs?: number }) => (
  <div className="flex flex-wrap items-end justify-between gap-3">
    <div className="flex gap-2">{tabs ? Array.from({ length: tabs }, (_, i) => <Skeleton key={i} className="h-9 w-28 rounded-lg" />) : <><Skeleton className="h-9 w-56 rounded-lg" /><Skeleton className="h-9 w-36 rounded-lg" /></>}</div>
    <Skeleton className="h-9 w-64 rounded-lg" />
  </div>
);
const Metrics = ({ n, cls }: { n: number; cls: string }) => <div className={cn('grid grid-cols-2 gap-3', cls)}>{Array.from({ length: n }, (_, i) => <MetricSkeleton key={i} />)}</div>;
const Devices = ({ n = 4 }: { n?: number }) => <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: n }, (_, i) => <DeviceSkeleton key={i} />)}</div>;

/** Esqueleto específico de cada página, seguindo a disposição real dos quadros. */
function layoutFor(path: string) {
  if (path.startsWith('/monitoramento/desempenho')) return <>
    <Toolbar /><Metrics n={6} cls="md:grid-cols-3 xl:grid-cols-6" />
    <ChartSkeleton height={300} />
    <div className="grid gap-4 lg:grid-cols-3"><ChartSkeleton height={200} /><ChartSkeleton height={200} /><ChartSkeleton height={200} /></div>
  </>;
  if (path.startsWith('/monitoramento/inversores')) return <>
    <Toolbar /><Devices />
    <div className="grid gap-4 lg:grid-cols-2"><ChartSkeleton height={240} /><ChartSkeleton height={240} /></div>
    <TableSkeleton rows={4} cols={6} />
  </>;
  if (path.startsWith('/monitoramento/strings')) return <>
    <Toolbar /><GridSkeleton rows={4} cols={12} />
    <div className="grid gap-4 lg:grid-cols-2"><ChartSkeleton height={220} /><ChartSkeleton height={220} /></div>
  </>;
  if (path.startsWith('/monitoramento/meteorologia')) return <>
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="space-y-3"><Skeleton className="h-3 w-72" /><div className="flex gap-2">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-20 w-24 rounded-lg" />)}</div></div>
      <div className="flex items-end gap-2"><Skeleton className="h-9 w-64 rounded-lg" /><Skeleton className="h-9 w-9 rounded-lg" /></div>
    </div>
    <div className="flex gap-2"><Skeleton className="h-9 w-40 rounded-lg" /><Skeleton className="h-9 w-40 rounded-lg" /></div>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <MetricSkeleton key={i} />)}</div>
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3"><ChartSkeleton className="xl:col-span-2" height={300} /><ListSkeleton rows={5} /></div>
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3"><ListSkeleton rows={6} /><ChartSkeleton height={200} /><ChartSkeleton height={200} /></div>
  </>;
  if (path.startsWith('/monitoramento/medicoes')) return <>
    <Toolbar tabs={2} /><Metrics n={6} cls="md:grid-cols-3 lg:grid-cols-6" />
    <div className="grid gap-4 xl:grid-cols-3"><ChartSkeleton className="xl:col-span-2" height={280} /><ChartSkeleton height={280} /></div>
    <div className="grid gap-4 xl:grid-cols-3"><ChartSkeleton height={180} /><ChartSkeleton height={180} /><ChartSkeleton height={180} /></div>
  </>;
  if (path.startsWith('/analise/eficiencia')) return <>
    <Toolbar /><Metrics n={5} cls="md:grid-cols-3 xl:grid-cols-5" />
    <div className="grid gap-4 lg:grid-cols-3"><ChartSkeleton className="lg:col-span-2" height={260} /><ListSkeleton rows={4} /></div>
    <div className="grid gap-4 lg:grid-cols-2"><ChartSkeleton height={200} /><ChartSkeleton height={200} /></div>
    <TableSkeleton rows={6} cols={7} />
  </>;
  if (path.startsWith('/analise/metas') || path.startsWith('/analise/modelo')) return <>
    <Toolbar /><Metrics n={5} cls="md:grid-cols-3 lg:grid-cols-5" />
    <div className="grid gap-4 lg:grid-cols-2"><ChartSkeleton height={220} /><ChartSkeleton height={220} /></div>
    <ChartSkeleton height={240} />
  </>;
  if (path.startsWith('/analise/qualidade')) return <>
    <div className="flex justify-end"><Skeleton className="h-9 w-64 rounded-lg" /></div>
    <GridSkeleton rows={4} cols={4} />
    <GridSkeleton rows={6} cols={10} />
    <div className="grid gap-4 lg:grid-cols-2"><TableSkeleton rows={5} cols={4} /><ListSkeleton rows={4} /></div>
  </>;
  if (path.startsWith('/eventos/alarmes')) return <>
    <Toolbar /><Metrics n={4} cls="grid-cols-4" />
    <TableSkeleton rows={8} cols={5} />
  </>;
  if (path.startsWith('/eventos/datalogger')) return <>
    <Toolbar /><Metrics n={4} cls="grid-cols-4" />
    <div className="grid gap-4 lg:grid-cols-2"><ListSkeleton rows={5} /><ChartSkeleton height={220} /></div>
  </>;
  if (path.startsWith('/contribuicoes-ambientais')) return <>
    <Toolbar /><Metrics n={4} cls="lg:grid-cols-4" />
    <div className="grid gap-4 lg:grid-cols-3"><ChartSkeleton className="lg:col-span-2" height={260} /><ListSkeleton rows={3} /></div>
  </>;
  if (path.startsWith('/relatorios')) return <>
    <div className="grid grid-cols-1 gap-3 md:grid-cols-5">{Array.from({ length: 5 }, (_, i) => <div key={i} className="rounded-xl border border-border bg-card p-4"><Skeleton className="size-8 rounded-lg" /><Skeleton className="mt-3 h-3.5 w-3/4" /><Skeleton className="mt-2 h-2.5 w-full" /></div>)}</div>
    <Toolbar />
    <TableSkeleton rows={10} cols={6} />
  </>;
  if (path.startsWith('/configuracoes')) return <>
    <div className="flex gap-2"><Skeleton className="h-9 w-28 rounded-lg" /><Skeleton className="h-9 w-40 rounded-lg" /></div>
    <div className="max-w-2xl space-y-4 rounded-xl border border-border bg-card p-5">{[0, 1, 2, 3].map(i => <div key={i} className="space-y-2"><Skeleton className="h-2.5 w-24" /><Skeleton className="h-9 w-full rounded-lg" /></div>)}<Skeleton className="h-9 w-48 rounded-lg" /></div>
  </>;
  return <>
    <Toolbar /><Metrics n={6} cls="md:grid-cols-3 lg:grid-cols-6" />
    <div className="grid gap-4 lg:grid-cols-3"><ChartSkeleton className="lg:col-span-2" height={280} /><ChartSkeleton height={280} /></div>
    <div className="grid gap-4 lg:grid-cols-2"><ChartSkeleton height={180} /><ChartSkeleton height={180} /></div>
  </>;
}

export function PageSkeleton({ path = '' }: { path?: string }) {
  return <div className="space-y-6 p-4 md:p-6" aria-busy="true" aria-label="Carregando dados">{layoutFor(path)}</div>;
}

/**
 * Mostra o skeleton enquanto as consultas iniciais da página carregam; a página
 * é montada por baixo (invisível) para iniciar as consultas e só aparece quando
 * todas terminam, evitando dados piscando ou faltando.
 */
export function PageLoadGate({ children, path }: { children: ReactNode; path: string }) {
  const qc = useQueryClient();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const cache = qc.getQueryCache();
    const t0 = Date.now();
    const WARM = 700; // janela de montagem da página antes de julgar
    let heldSince = 0;
    // Só consideram-se as consultas que esta página montou (observadores > 0),
    // para que dados já guardados de outra tela não adiantem a liberação.
    const settled = () => {
      if (Date.now() - t0 < WARM) return false;
      const obs = cache.getAll().filter((q) => q.getObserversCount() > 0);
      if (obs.length === 0) return Date.now() - t0 > 600; // página sem consultas
      const grace = Date.now() - t0 > 500; // consultas desativadas ficam ociosas
      return obs.every((q) =>
        q.state.data !== undefined ||
        q.state.status === 'error' ||
        (q.state.fetchStatus === 'idle' && grace),
      );
    };
    const iv = setInterval(() => {
      if (!settled()) { heldSince = 0; return; }
      const now = Date.now();
      if (!heldSince) { heldSince = now; return; }
      if (now - heldSince >= 180) setReady(true); // aguarda consultas encadeadas
    }, 60);
    const fb = setTimeout(() => setReady(true), 20000);
    return () => { clearInterval(iv); clearTimeout(fb); };
  }, [qc]);
  return (
    <div className="grid">
      {!ready && <div className="col-start-1 row-start-1"><PageSkeleton path={path} /></div>}
      <div className={cn('col-start-1 row-start-1 min-w-0', ready ? 'animate-in fade-in duration-300' : 'invisible pointer-events-none')} aria-hidden={!ready}>{children}</div>
    </div>
  );
}
