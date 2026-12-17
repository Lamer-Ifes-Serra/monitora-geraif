import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { DATALOGGER } from '@/data/simulatedData';
import { useQuery } from '@tanstack/react-query';
import { getLatestReadings } from '@/lib/inverter.functions';

const fmtBrt = (iso: string | null) => iso ? new Date(new Date(iso).getTime() - 3 * 3600000).toISOString().replace(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2}).*$/, '$3/$2 $4') : '—';

/** Status de conexão do datalogger; o ciclo de aquisição define a última sincronização. */
export function DataloggerStatus() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const latest = useQuery({ queryKey: ['latest-readings'], queryFn: () => getLatestReadings(), refetchInterval: 300000, staleTime: 60000 });
  const cycle = 900; // estação grava a cada 15 min
  const lastMs = latest.data?.weather ? new Date(latest.data.weather).getTime() : null;
  const elapsed = now == null || lastMs == null ? 0 : Math.max(0, Math.floor((now - lastMs) / 1000));
  const next = Math.max(0, cycle - (elapsed % cycle));
  const stale = lastMs != null && elapsed > cycle * 2;
  const ago = lastMs == null ? '—' : elapsed < 60 ? `${elapsed}s` : elapsed < 7200 ? `${Math.floor(elapsed / 60)} min` : elapsed < 172800 ? `${Math.floor(elapsed / 3600)} h` : `${Math.floor(elapsed / 86400)} dias`;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" aria-label="Status do datalogger" className="flex h-9 items-center gap-2 rounded-md border border-border bg-card px-3 text-xs font-medium transition-colors hover:border-input">
          <span className="relative flex h-2 w-2">
            <span className={`absolute inset-0 rounded-full ${stale ? 'bg-alert' : 'bg-gen'} animate-ping-soft`} />
            <span className={`relative h-2 w-2 rounded-full ${stale ? 'bg-alert' : 'bg-gen'}`} />
          </span>
          <span className={stale ? 'text-alert' : 'text-gen'}>{stale ? 'Sem dados recentes' : 'Conectado'}</span>
          <span className="hidden text-muted-foreground xl:inline">· atualizado há {ago}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-4">
        <div className="text-[10px] uppercase tracking-widest text-data">Datalogger e sincronização</div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {[
            ['Estação', fmtBrt(latest.data?.weather ?? null)],
            ['Inversores', fmtBrt(latest.data?.inverters ?? null)],
            ['Última leitura', `há ${ago}`],
            ['Próxima em', stale ? '—' : `${Math.floor(next / 60)}:${String(next % 60).padStart(2, '0')}`],
            ['Comunicação', DATALOGGER.communication],
            ['Intervalo', `${cycle / 60} min`],
            ['Disponibilidade', `${DATALOGGER.availability}%`],
          ].map(([l, v]) => (
            <div key={l} className="rounded-lg bg-secondary p-2">
              <div className="text-[9px] uppercase tracking-wider text-muted-foreground">{l}</div>
              <div className="mt-0.5 font-mono text-[12px] text-foreground">{v}</div>
            </div>
          ))}
        </div>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-secondary"><div className="h-full bg-gen transition-all duration-1000" style={{ width: `${stale ? 100 : ((elapsed % cycle) / cycle) * 100}%` }} /></div>
        <Link to="/eventos/datalogger" className="mt-3 block text-[11px] text-data hover:underline">Ver detalhes da comunicação →</Link>
      </PopoverContent>
    </Popover>
  );
}
