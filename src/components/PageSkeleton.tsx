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

const CARD = 'rounded-xl border border-border bg-card';
const n = (k: number) => Array.from({ length: k }, (_, i) => i);

/** Seletor de período: rótulo, granularidade e campos de data. */
const Period = ({ fields = [168], first = 271 }: { fields?: number[]; first?: number }) => (
  <div className="space-y-2.5">
    <Skeleton className="h-3 w-28" />
    <div className="flex flex-wrap gap-2"><Skeleton className="h-10 max-w-full rounded-lg" style={{ width: first }} />{fields.map((w, i) => <Skeleton key={i} className="h-10 rounded-lg" style={{ width: w }} />)}</div>
  </div>
);

/** Indicador com a altura do cartão real. */
const M = ({ h, compact }: { h: number; compact?: boolean }) => (
  <div className={cn(CARD, 'flex flex-col justify-between px-4 py-3.5')} style={{ height: h }}>
    <div className="flex items-center justify-between"><Skeleton className="h-2.5 w-20" />{!compact && <Skeleton className="size-3.5 rounded-full" />}</div>
    <div className="flex items-baseline gap-1.5"><Skeleton className="h-6 w-16" /><Skeleton className="h-3 w-7" /></div>
    {!compact && <Skeleton className="h-2.5 w-24" />}
  </div>
);

/** Gráfico (barras, curva ou rosca) com a altura do quadro real. */
const C = ({ h, kind = 'bars', className }: { h: number; kind?: 'bars' | 'line' | 'donut'; className?: string }) => (
  <div className={cn(CARD, 'flex flex-col overflow-hidden p-5', className)} style={{ height: h }}>
    <div className="flex items-center justify-between gap-3"><Skeleton className="h-3 w-44 max-w-[60%]" /><Skeleton className="h-2.5 w-20" /></div>
    {kind === 'donut' ? (
      <div className="flex min-h-0 flex-1 items-center justify-center gap-6 pt-4"><Skeleton className="size-28 shrink-0 rounded-full" /><div className="space-y-2.5">{n(4).map(i => <Skeleton key={i} className="h-2.5 w-20" />)}</div></div>
    ) : <>
      <div className="mt-5 flex min-h-0 flex-1 gap-3">
        <div className="flex flex-col justify-between py-1">{n(5).map(i => <Skeleton key={i} className="h-2 w-6" />)}</div>
        <div className="flex min-w-0 flex-1 items-end gap-1.5 border-b border-l border-border/60 pb-px pl-1">
          {kind === 'line'
            ? <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full animate-pulse fill-primary/10"><path d="M0 100 L0 95 C12 93 20 72 30 54 S44 24 52 20 S62 42 68 32 S84 80 100 94 L100 100 Z" /></svg>
            : BARS.map((v, i) => <Skeleton key={i} className="flex-1 rounded-b-none rounded-t-sm" style={{ height: `${v}%`, animationDelay: `${i * 60}ms` }} />)}
        </div>
      </div>
      <div className="ml-9 mt-2 flex justify-between">{n(6).map(i => <Skeleton key={i} className="h-2 w-8" />)}</div>
    </>}
  </div>
);

/** Quadro com linhas rótulo/valor. */
const L = ({ h, rows = 5, icon, className }: { h: number; rows?: number; icon?: boolean; className?: string }) => (
  <div className={cn(CARD, 'flex flex-col overflow-hidden p-5', className)} style={{ height: h }}>
    <Skeleton className="h-3 w-40" />
    <div className="mt-5 flex min-h-0 flex-1 flex-col justify-around">
      {n(rows).map(i => <div key={i} className="flex items-center gap-3">{icon && <Skeleton className="size-8 shrink-0 rounded-lg" />}<Skeleton className="h-3" style={{ width: `${30 + (i * 13) % 25}%` }} /><Skeleton className="ml-auto h-3 w-14" /></div>)}
    </div>
  </div>
);

/** Tabela com cabeçalho e linhas. */
const T = ({ h, rows, cols, className }: { h: number; rows: number; cols: number; className?: string }) => (
  <div className={cn(CARD, 'flex flex-col overflow-hidden p-5', className)} style={{ height: h }}>
    <Skeleton className="h-3 w-56 max-w-[70%]" />
    <div className="mt-5 grid min-h-0 flex-1 content-around gap-x-6" style={{ gridTemplateColumns: `2fr repeat(${cols - 1}, minmax(0, 1fr))` }}>
      {n(cols).map(i => <Skeleton key={`h${i}`} className="h-2.5 w-3/5 bg-primary/15" />)}
      {n(rows * cols).map(i => <Skeleton key={i} className={cn('h-3', i % cols === 0 ? 'w-3/5' : 'w-1/2')} />)}
    </div>
  </div>
);

/** Quadro genérico com título e conteúdo próprio. */
const B = ({ h, children, className }: { h: number; children?: ReactNode; className?: string }) => (
  <div className={cn(CARD, 'flex flex-col overflow-hidden p-5', className)} style={{ height: h }}><Skeleton className="h-3 w-48" /><div className="mt-4 min-h-0 flex-1 space-y-4">{children}</div></div>
);
const Lines = ({ k = 3 }: { k?: number }) => <div className="space-y-2.5">{n(k).map(i => <Skeleton key={i} className="h-2.5" style={{ width: `${90 - i * 18}%` }} />)}</div>;
const Tiles = ({ k, cls, h = 64 }: { k: number; cls: string; h?: number }) => <div className={cn('grid gap-3', cls)}>{n(k).map(i => <Skeleton key={i} className="rounded-lg" style={{ height: h }} />)}</div>;
const Ms = ({ k, h, cls, compact }: { k: number; h: number; cls: string; compact?: boolean }) => <div className={cn('grid gap-3', cls)}>{n(k).map(i => <M key={i} h={h} {...(compact ? { compact } : {})} />)}</div>;

/** Esqueleto de cada página: mesmas grades e alturas dos quadros reais. */
function layoutFor(path: string) {
  if (path.startsWith('/monitoramento/desempenho')) return <>
    <Period fields={[152]} />
    <Ms k={6} h={120} cls="grid-cols-2 md:grid-cols-3 xl:grid-cols-6" />
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2"><C h={318} kind="line" /><C h={318} /></div>
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3"><L h={222} rows={4} /><L h={222} rows={4} /><C h={222} kind="donut" /></div>
  </>;
  if (path.startsWith('/monitoramento/inversores')) return <>
    <Period />
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{n(4).map(i => (
      <div key={i} className={cn(CARD, 'flex flex-col justify-between p-4')} style={{ height: 224 }}>
        <div className="flex items-center justify-between"><Skeleton className="h-4 w-16" /><Skeleton className="h-5 w-16 rounded-full" /></div>
        <div className="flex items-baseline gap-2"><Skeleton className="h-7 w-20" /><Skeleton className="h-3 w-10" /></div>
        <div className="grid grid-cols-2 gap-3">{n(4).map(j => <div key={j} className="space-y-1.5"><Skeleton className="h-2.5 w-14" /><Skeleton className="h-3.5 w-12" /></div>)}</div>
        <Skeleton className="h-1.5 w-full rounded-full" />
      </div>
    ))}</div>
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2"><C h={385} kind="line" /><C h={385} /></div>
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-3"><C h={351} kind="line" /><B h={351}><Tiles k={24} cls="grid-cols-6" h={36} /></B><L h={351} rows={5} /></div>
  </>;
  if (path.startsWith('/monitoramento/strings')) return <>
    <div className="flex flex-wrap items-end gap-2"><div className="flex gap-2">{n(4).map(i => <Skeleton key={i} className="h-9 w-24 rounded-lg" />)}</div><div className="ml-auto"><Period /></div></div>
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2"><C h={342} /><C h={342} kind="line" /></div>
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{n(4).map(i => (
      <div key={i} className={cn(CARD, 'p-4')} style={{ height: 182 }}>
        <div className="flex items-center justify-between"><Skeleton className="h-3 w-24" /><Skeleton className="h-3 w-48" /></div>
        <Tiles k={3} cls="mt-4 grid-cols-3" h={112} />
      </div>
    ))}</div>
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2"><B h={422}><Lines k={2} /><Tiles k={12} cls="grid-cols-4" h={52} /><Lines k={2} /></B><B h={422}><Lines k={1} /><Tiles k={4} cls="grid-cols-4" h={44} /><Skeleton className="h-44 w-full rounded-lg" /></B></div>
  </>;
  if (path.startsWith('/monitoramento/meteorologia')) return <>
    <div className="flex flex-wrap items-start justify-between gap-4"><Skeleton className="mt-7 h-[60px] w-[284px] rounded-xl" /><Period /></div>
    <Ms k={8} h={102} cls="grid-cols-1 sm:grid-cols-2 xl:grid-cols-4" />
    <Skeleton className="mx-auto h-4 w-44" />
    <div className="flex flex-wrap items-center justify-between gap-3"><Skeleton className="h-9 w-72 max-w-full rounded-lg" /><Skeleton className="h-9 w-40 rounded-lg" /></div>
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3"><C h={379} kind="line" className="xl:col-span-2" /><C h={379} kind="line" /></div>
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3"><L h={340} rows={7} /><C h={340} kind="line" /><C h={340} /></div>
  </>;
  if (path.startsWith('/monitoramento/medicoes')) return <>
    <div className="flex flex-wrap items-end gap-2"><Skeleton className="h-11 w-[307px] max-w-full rounded-xl" /><div className="ml-auto"><Period /></div></div>
    <Ms k={4} h={76} cls="grid-cols-2 md:grid-cols-4" compact />
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3"><C h={310} kind="line" className="xl:col-span-2" /><C h={310} kind="line" /></div>
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3"><L h={310} rows={4} /><C h={310} kind="line" /><L h={310} rows={5} /></div>
  </>;
  if (path.startsWith('/analise/eficiencia')) return <>
    <div className="space-y-4"><Period first={213} fields={[152, 100]} /><Period fields={[152, 100]} /></div>
    <div className="grid grid-cols-2 items-start gap-3 md:grid-cols-3 xl:grid-cols-5">{n(5).map(i => <div key={i} className="space-y-1.5"><M h={81} compact /><Skeleton className="mx-2 h-8 rounded-lg" /></div>)}</div>
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-3"><C h={350} className="lg:col-span-2" /><L h={350} rows={5} /></div>
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2"><div className="space-y-3"><div className="space-y-2.5 border-l-2 border-border py-3 pl-4" style={{ height: 90 }}><Skeleton className="h-3 w-40" /><Lines k={2} /></div><B h={227}><Tiles k={3} cls="grid-cols-3" h={72} /><Skeleton className="h-1.5 w-full rounded-full" /><Lines k={1} /></B></div><L h={329} rows={7} /></div>
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2"><L h={229} rows={5} /><L h={229} rows={4} /></div>
    <T h={494} rows={10} cols={7} />
  </>;
  if (path.startsWith('/analise/metas') || path.startsWith('/analise/modelo')) return <>
    <div className="flex flex-wrap items-end gap-3"><Skeleton className="h-10 w-40 rounded-lg" /><div className="ml-auto"><Period fields={[152]} /></div></div>
    <Ms k={5} h={102} cls="grid-cols-2 lg:grid-cols-5" />
    <B h={141}><Skeleton className="h-7 w-24" /><Skeleton className="h-2.5 w-full rounded-full" /></B>
    <C h={390} />
    <B h={142}><Tiles k={7} cls="grid-cols-4 lg:grid-cols-7" h={64} /></B>
    <Ms k={4} h={76} cls="grid-cols-2 md:grid-cols-4" compact />
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2"><C h={371} /><C h={371} kind="line" /></div>
    <div className={cn(CARD, 'p-4')} style={{ height: 68 }}><Lines k={2} /></div>
  </>;
  if (path.startsWith('/analise/qualidade')) return <>
    <div className="flex flex-wrap items-end justify-end gap-3"><Period fields={[152, 100]} /></div>
    <T h={510} rows={11} cols={4} />
    <B h={291}><Skeleton className="h-2.5 w-32" /><Tiles k={4} cls="grid-cols-2 xl:grid-cols-4" h={180} /></B>
    <T h={366} rows={8} cols={5} />
    <div className="grid items-start gap-4 xl:grid-cols-2"><L h={444} rows={8} /><div className="space-y-4"><B h={115}><Lines k={2} /></B><B h={342}><Tiles k={4} cls="grid-cols-2" h={120} /></B></div></div>
  </>;
  if (path.startsWith('/eventos/alarmes')) return <>
    <Ms k={4} h={73} cls="grid-cols-2 md:grid-cols-4" compact />
    <Skeleton className="h-[38px] w-[423px] max-w-full rounded-lg" />
    <div className="flex flex-wrap items-center gap-1.5">{n(5).map(i => <Skeleton key={i} className="h-5 w-20 rounded-full" />)}</div>
    <L h={406} rows={5} icon />
  </>;
  if (path.startsWith('/eventos/datalogger')) return <>
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2"><L h={372} rows={7} /><L h={372} rows={6} /></div>
    <B h={328}><Lines k={1} /><Tiles k={7} cls="grid-cols-4 lg:grid-cols-7" h={72} /><Tiles k={4} cls="grid-cols-2 lg:grid-cols-4" h={72} /></B>
    <L h={306} rows={6} />
  </>;
  if (path.startsWith('/contribuicoes-ambientais')) return <>
    <div className={cn(CARD, 'space-y-4 p-6')} style={{ height: 247 }}><Skeleton className="h-3 w-32" /><Skeleton className="h-7 w-96 max-w-full" /><Lines k={2} /><Period fields={[100]} /></div>
    <Ms k={6} h={126} cls="grid-cols-2 md:grid-cols-3 xl:grid-cols-6" />
    <C h={350} />
    <div className="space-y-3"><Skeleton className="h-3.5 w-56" /><Ms k={4} h={102} cls="grid-cols-2 lg:grid-cols-4" /></div>
    <div className="grid gap-6 border-t border-border pt-5 md:grid-cols-3">{n(3).map(i => <Lines key={i} k={3} />)}</div>
  </>;
  if (path.startsWith('/relatorios')) return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className={cn(CARD, 'p-5')} style={{ height: 901 }}><Skeleton className="h-3 w-36" /><div className="mt-6 space-y-7">{n(5).map(i => <div key={i} className="space-y-2"><Skeleton className="h-3 w-2/3" /><Skeleton className="h-2.5 w-full" /></div>)}</div></div>
      <div className="space-y-4 lg:col-span-2">
        <B h={223}><Period fields={[152, 100]} /><div className="flex flex-wrap gap-2">{n(3).map(i => <Skeleton key={i} className="h-9 w-32 rounded-lg" />)}</div></B>
        <B h={662}><Tiles k={6} cls="grid-cols-3" h={48} /><div className="grid gap-x-6 gap-y-4" style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))' }}>{n(60).map(i => <Skeleton key={i} className={cn('h-3', i < 5 ? 'w-3/5 bg-primary/15' : 'w-1/2')} />)}</div></B>
      </div>
    </div>
  );
  if (path.startsWith('/configuracoes')) return <>
    <Skeleton className="h-11 w-[232px] rounded-xl" />
    <div className="space-y-4"><B h={106}><Lines k={2} /></B><B h={154}><Lines k={1} /><Skeleton className="h-9 w-48 rounded-lg" /></B></div>
  </>;
  return <>
    <div className="flex flex-wrap items-end justify-between gap-3"><Period /><Skeleton className="h-[60px] w-[264px] rounded-xl" /></div>
    <Ms k={6} h={131} cls="grid-cols-2 md:grid-cols-3 lg:grid-cols-6" />
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2"><C h={367} kind="line" /><C h={367} kind="line" /></div>
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2"><L h={304} rows={4} icon /><L h={304} rows={6} /></div>
  </>;
}

export function PageSkeleton({ path = '' }: { path?: string }) {
  return <div className="space-y-6 p-4 md:p-6" aria-busy="true" aria-label="Carregando dados" data-path={path}>{layoutFor(path)}</div>;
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
    const started = Date.now();
    let settledSince = 0;
    // Consultas com dados em cache também podem estar atualizando. Aguarda todas
    // as consultas observadas; pending + idle é uma consulta desativada.
    const iv = setInterval(() => {
      const now = Date.now();
      const waiting = now - started < 700 || cache.getAll().some(q =>
        q.getObserversCount() > 0 && q.state.fetchStatus === 'fetching',
      );
      if (waiting) { settledSince = 0; return; }
      if (!settledSince) { settledSince = now; return; }
      if (now - settledSince >= 180) { setReady(true); clearInterval(iv); }
    }, 60);
    // Não libera por tempo: consultas lentas devem continuar no skeleton.
    return () => clearInterval(iv);
  }, [qc]);
  return (
    <div className="grid">
      {!ready && <div className="col-start-1 row-start-1"><PageSkeleton path={path} /></div>}
      <div className={cn('col-start-1 row-start-1 min-w-0', ready ? '' : 'invisible pointer-events-none')} aria-hidden={!ready}>{children}</div>
    </div>
  );
}
