import { useState } from 'react';
import { ALARMS } from '@/data/simulatedData';
import { Page, Card, SectionHeader, TagFilter } from '@/components/geraif';

const tagOf = (a: { equipment: string; type: string }) => [(a.equipment.split(' ')[0] ?? a.equipment).replace('Est.', 'Estação'), a.type];

const SEVERITY_CFG = {
  critical: { label: 'Crítico', cls: 'bg-crit/10 text-crit border-crit/30', dot: 'var(--crit)' },
  warning:  { label: 'Alerta',  cls: 'bg-alert/10 text-alert border-alert/30', dot: 'var(--alert)' },
  info:     { label: 'Aviso',   cls: 'bg-data/10 text-data border-data/30', dot: 'var(--data)' },
};

const alarmDate = (date: string, time: string) => `${date.split('-').reverse().join('/')} ${time}`;

type AlarmFilter = 'todos' | 'críticos' | 'alertas' | 'avisos' | 'ativos' | 'resolvidos';

export default function AlarmsOccurrences() {
  const [filter, setFilter] = useState<AlarmFilter>('todos');
  const [selected, setSelected] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const allTags = [...new Set(ALARMS.flatMap(tagOf))].map(t => ({ id: t, label: t, count: ALARMS.filter(a => tagOf(a).includes(t)).length }));

  const filters: { id: AlarmFilter; label: string }[] = [
    { id: 'todos', label: 'Todos' },
    { id: 'ativos', label: 'Ativos' },
    { id: 'resolvidos', label: 'Resolvidos' },
    { id: 'críticos', label: 'Críticos' },
    { id: 'alertas', label: 'Alertas' },
    { id: 'avisos', label: 'Avisos' },
  ];

  const filtered = ALARMS.filter(a => tags.every(t => tagOf(a).includes(t))).filter(a => {
    if (filter === 'todos') return true;
    if (filter === 'ativos') return a.status === 'ativo';
    if (filter === 'resolvidos') return a.status === 'resolvido';
    if (filter === 'críticos') return a.severity === 'critical';
    if (filter === 'alertas') return a.severity === 'warning';
    if (filter === 'avisos') return a.severity === 'info';
    return true;
  });

  const counts = {
    ativos: ALARMS.filter(a => a.status === 'ativo').length,
    critical: ALARMS.filter(a => a.severity === 'critical').length,
    warning: ALARMS.filter(a => a.severity === 'warning').length,
  };

  const selectedAlarm = ALARMS.find(a => a.id === selected);

  return (
    <Page>
      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-card border border-border rounded-lg px-4 py-3">
          <div className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1">Total</div>
          <div className="font-mono text-xl text-foreground">{ALARMS.length}</div>
        </div>
        <div className="bg-card border border-border rounded-lg px-4 py-3">
          <div className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1">Ativos</div>
          <div className="font-mono text-xl text-alert">{counts.ativos}</div>
        </div>
        <div className="bg-card border border-border rounded-lg px-4 py-3">
          <div className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1">Críticos</div>
          <div className="font-mono text-xl text-crit">{counts.critical}</div>
        </div>
        <div className="bg-card border border-border rounded-lg px-4 py-3">
          <div className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1">Alertas</div>
          <div className="font-mono text-xl text-irr">{counts.warning}</div>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 bg-card border border-border rounded-lg p-1 w-fit max-w-full flex-wrap">
        {filters.map(f => (
          <button key={f.id} onClick={() => setFilter(f.id)}
            className={`px-3 py-1.5 rounded-md text-[12px] font-medium transition-colors ${
              filter === f.id ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground/85'
            }`}>
            {f.label}
          </button>
        ))}
      </div>

      <TagFilter tags={allTags} active={tags} onToggle={t => setTags(p => p.includes(t) ? p.filter(x => x !== t) : [...p, t])} onClear={() => setTags([])} />

      {/* Alarm list */}
      <Card>
        <div className="divide-y divide-border">
          {filtered.length === 0 && <div className="px-5 py-8 text-center text-[12px] text-muted-foreground">Nenhuma ocorrência com os filtros selecionados.</div>}
          {filtered.map(alarm => {
            const sev = SEVERITY_CFG[alarm.severity as keyof typeof SEVERITY_CFG] ?? SEVERITY_CFG.info;
            const isSelected = selected === alarm.id;
            return (
              <div key={alarm.id}>
                <button
                  className={`w-full text-left px-5 py-4 hover:bg-secondary transition-colors grid grid-cols-[minmax(0,1fr)_auto] sm:flex items-start gap-4 ${isSelected ? 'bg-secondary' : ''}`}
                  onClick={() => setSelected(s => s === alarm.id ? null : alarm.id)}
                >
                  <div className="hidden sm:block mt-0.5 shrink-0">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: sev.dot, boxShadow: alarm.status === 'ativo' ? `0 0 6px ${sev.dot}` : 'none' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-medium text-[13px] text-foreground">{alarm.equipment}</span>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border ${sev.cls}`}>
                        {sev.label}
                      </span>
                      <span className="text-[11px] text-muted-foreground">{alarm.type}</span>
                    </div>
                    <div className="text-[12px] text-muted-foreground mt-0.5">{alarm.description}</div>
                  </div>
                  <div className="text-right shrink-0 col-span-2 sm:col-auto">
                    <div className="font-mono text-[12px] text-foreground/85">{alarmDate(alarm.date, alarm.start)}</div>
                    {alarm.end && <div className="font-mono text-[11px] text-muted-foreground">→ {alarmDate(alarm.date, alarm.end)}</div>}
                    <div className={`text-[11px] mt-1 ${alarm.status === 'ativo' ? 'text-alert' : 'text-gen'}`}>
                      {alarm.status === 'ativo' ? '● Ativo' : '✓ Resolvido'}
                    </div>
                  </div>
                </button>

                {isSelected && selectedAlarm && (
                  <div className="px-5 pb-4 bg-card border-t border-border">
                    <SectionHeader>Detalhes da Ocorrência</SectionHeader>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-[12px]">
                      {[
                        { l: 'ID', v: selectedAlarm.id },
                        { l: 'Equipamento', v: selectedAlarm.equipment },
                        { l: 'Tipo', v: selectedAlarm.type },
                        { l: 'Severidade', v: sev.label },
                        { l: 'Início', v: alarmDate(selectedAlarm.date, selectedAlarm.start) },
                        { l: 'Fim', v: selectedAlarm.end ? alarmDate(selectedAlarm.date, selectedAlarm.end) : 'Em curso' },
                        { l: 'Duração', v: selectedAlarm.duration },
                        { l: 'Status', v: selectedAlarm.status === 'ativo' ? 'Ativo' : 'Resolvido' },
                      ].map(item => (
                        <div key={item.l} className="bg-secondary rounded px-3 py-2">
                          <div className="text-[10px] text-muted-foreground uppercase tracking-wider">{item.l}</div>
                          <div className="font-mono text-[12px] text-foreground mt-0.5">{item.v}</div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 text-[12px] text-muted-foreground">{selectedAlarm.description}</div>
                  </div>
                )}
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="px-5 py-10 text-center text-muted-foreground text-[13px]">
              Nenhuma ocorrência encontrada para o filtro selecionado.
            </div>
          )}
        </div>
      </Card>
    </Page>
  );
}
