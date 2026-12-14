import { useQuery } from '@tanstack/react-query';
import type { DateGranularity } from '@/components/DatePeriodSelector';
import { PvReadingCard } from './PvReadingCard';
import { Card, SectionHeader } from '@/components/geraif';
import { getInverterCoverage, type InverterCoverage as Coverage } from '@/lib/inverter.functions';
import { coverageTone, toneText } from '@/lib/coverage-tone';
import { mpptStrings } from '@/lib/mppt-groups';

export const coverageQuery = (granularity: DateGranularity, date: string) => ({ queryKey: ['inverter-coverage', granularity, date], queryFn: () => getInverterCoverage({ data: { granularity, date } }), enabled: Boolean(date), staleTime: 300000 });

/** Recebimento real dos inversores (15 min) agrupado por MPPT e suas strings no período escolhido na página. */
export function InverterCoverage({ granularity, date, lastDate }: { granularity: DateGranularity; date: string; lastDate: string | null }) {
  const q = useQuery(coverageQuery(granularity, date));
  if (!date) return null;
  return (
    <Card className="p-5">
      <div className="mb-3">
        <SectionHeader className="mb-1">Leituras dos inversores</SectionHeader>
        <span className="text-[11px] text-muted-foreground">Última data · <span className="font-mono text-foreground">{lastDate?.split('-').reverse().join('/') ?? '—'}</span></span>
      </div>
      {!q.data ? <div className="text-[12px] text-muted-foreground">{q.isError ? 'Não foi possível consultar.' : 'Carregando…'}</div> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {q.data.map(c => <InverterBlock key={c.inverterId} c={c} />)}
        </div>
      )}
    </Card>
  );
}

function InverterBlock({ c }: { c: Coverage }) {
  const mppts = c.mppts.filter(m => m.hasData);
  const shown = (mppts.length ? mppts : c.mppts).map(m => withStrings(m, stringsOf(c, m.channel)));
  const received = shown.reduce((a, m) => a + m.slots, 0);
  const expected = c.acExpected * shown.length;
  const pct = expected > 0 ? (received / expected) * 100 : null;
  const tone = coverageTone(received, expected);
  return (
    <div className="rounded-lg bg-secondary p-3">
      <div className="flex items-baseline justify-between">
        <span className="font-mono text-[13px] text-foreground">{c.inverterId}</span>
        <span className={`font-mono text-[13px] ${toneText[tone]}`}>{pct == null ? '—' : `${pct.toFixed(1)}%`}</span>
      </div>
      <div className="mt-2 space-y-2">
        {shown.map(m => {
          const strings = stringsOf(c, m.channel);
          return (
            <div key={m.channel} className="flex items-center">
              <div className="flex min-w-0 flex-wrap items-center gap-1">
                <PvReadingCard inverterId={c.inverterId} reading={m} expected={c.acExpected} label={`MPPT${m.channel}`} className="min-w-14 px-1" />
                {strings.some(s => s.hasData)
                  ? strings.map(s => <PvReadingCard key={s.channel} inverterId={c.inverterId} reading={s} expected={c.acExpected} className="min-w-9 px-1" />)
                  : <span className="text-[10px] text-muted-foreground">sem strings individuais</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const stringsOf = (c: Coverage, mppt: number) => mpptStrings(mppt).map(ch => c.strings.find(s => s.channel === ch)).filter((s): s is NonNullable<typeof s> => Boolean(s));

/** Hierarquia diurna: PV individual; MPPT = junção dos blocos das suas PVs; inversor = junção de todos os MPPTs. O MPPT recebe a média do recebimento das suas três strings, para que uma string sem dados reduza o percentual do grupo. */
function withStrings(m: Coverage['mppts'][number], strings: Coverage['strings']) {
  if (!strings.some(s => s.hasData)) return m;
  return { ...m, slots: strings.reduce((a, s) => a + s.slots, 0) / strings.length };
}
