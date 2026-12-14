import { DATALOGGER } from '@/data/simulatedData';
import { Page, Card, SectionHeader } from '@/components/geraif';

function ArchNode({ label, sub, color = 'var(--border)' }: { label: string; sub?: string; color?: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className="bg-secondary border rounded-lg px-3 py-2.5 text-center min-w-[110px]" style={{ borderColor: color }}>
        <div className="text-[12px] font-medium text-foreground">{label}</div>
        {sub && <div className="text-[10px] text-muted-foreground mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}

function Arrow() {
  return (
    <div className="flex items-center justify-center text-muted-foreground px-1">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-4 h-4">
        <path d="M9 5l7 7-7 7" />
      </svg>
    </div>
  );
}

export default function DataloggerCommunication() {
  const signalBars = Math.round(((DATALOGGER.signalStrength + 100) / 60) * 4);

  return (
    <Page>
      {/* Datalogger info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5">
          <SectionHeader>Datalogger</SectionHeader>
          <div className="space-y-2 text-[12px]">
            {[
              { l: 'Número de Série (PN)', v: DATALOGGER.pn },
              { l: 'Tipo / Modelo', v: DATALOGGER.type },
              { l: 'Firmware', v: DATALOGGER.firmware },
              { l: 'Interface de Comunicação', v: DATALOGGER.communication },
              { l: 'Frequência de Aquisição', v: `${DATALOGGER.acquisitionInterval} s · agregado em 15 min` },
              { l: 'Baud Rate Configurado', v: `${DATALOGGER.baudRate} bps` },
            ].map(item => (
              <div key={item.l} className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">{item.l}</span>
                <span className="font-mono text-foreground/85">{item.v}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 text-[10px] text-muted-foreground border border-border rounded p-2">
            O parâmetro de baud rate é uma configuração da interface local e não determina o protocolo de comunicação remota utilizado.
          </div>
        </Card>

        <Card className="p-5">
          <SectionHeader>Status de Comunicação</SectionHeader>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-muted-foreground">Status</span>
              <span className="flex items-center gap-1.5 text-gen text-[13px] font-medium">
                <span className="w-2 h-2 rounded-full bg-gen animate-pulse" />
                Normal
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="text-[12px] text-muted-foreground">Última Comunicação</span>
              <span className="font-mono text-[12px] text-foreground">{DATALOGGER.lastComm}</span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="text-[12px] text-muted-foreground">Intensidade do Sinal</span>
              <div className="flex items-center gap-2">
                <div className="flex items-end gap-0.5 h-4">
                  {[1, 2, 3, 4].map(b => (
                    <div key={b} className="w-1.5 rounded-sm" style={{
                      height: `${b * 25}%`,
                      backgroundColor: b <= signalBars ? 'var(--gen)' : 'var(--border)',
                    }} />
                  ))}
                </div>
                <span className="font-mono text-[12px] text-foreground/85">{DATALOGGER.signalStrength} dBm ({DATALOGGER.signalQuality})</span>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="text-[12px] text-muted-foreground">Registros Recebidos</span>
              <span className="font-mono text-[12px] text-foreground">{DATALOGGER.recordsReceived.toLocaleString('pt-BR')}</span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="text-[12px] text-muted-foreground">Registros Ausentes</span>
              <span className="font-mono text-[12px] text-alert">{DATALOGGER.recordsMissing}</span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="text-[12px] text-muted-foreground">Disponibilidade</span>
              <span className="font-mono text-[12px] text-data">{DATALOGGER.availability.toFixed(1)}%</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Architecture */}
      <Card className="p-6">
        <SectionHeader>Arquitetura do Sistema GERAIF</SectionHeader>
        <div className="text-[11px] text-muted-foreground mb-4">
          Representação conceitual da plataforma e sua proposta de funcionamento — alguns componentes estão em fase de implantação.
        </div>

        {/* Architecture diagram — horizontal flow */}
        <div className="overflow-x-auto pb-2">
          <div className="flex items-center gap-1 min-w-max">
            <div className="flex flex-col gap-2">
              <ArchNode label="Inversores" sub="INV01–04" color="var(--gen)" />
              <ArchNode label="Sensores Met." sub="GHI, T, Vento" color="var(--irr)" />
            </div>
            <Arrow />
            <ArchNode label="Datalogger" sub="Wi-Fi Plug07" color="var(--data)" />
            <Arrow />
            <ArchNode label="Comunicação" sub="Wi-Fi / Internet" color="var(--border)" />
            <Arrow />
            <ArchNode label="Banco de Dados" sub="PostgreSQL" color="var(--purple)" />
            <Arrow />
            <div className="flex flex-col gap-2">
              <ArchNode label="Tratamento" sub="Python / Pandas" color="var(--muted-foreground)" />
              <ArchNode label="Modelagem" sub="pvlib" color="var(--muted-foreground)" />
            </div>
            <Arrow />
            <ArchNode label="FastAPI" sub="REST API" color="var(--purple)" />
            <Arrow />
            <ArchNode label="GERAIF" sub="Dashboard" color="var(--gen)" />
          </div>
        </div>

        {/* Legend labels */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5 text-[11px]">
          {[
            { label: 'Edge', desc: 'Sensores e inversores fisicamente instalados na usina', color: 'var(--gen)' },
            { label: 'Datalogger', desc: 'Coleta e armazenamento local de dados brutos', color: 'var(--data)' },
            { label: 'Backend', desc: 'FastAPI para processamento, modelagem e exposição de dados', color: 'var(--purple)' },
            { label: 'Plataforma', desc: 'GERAIF — interface de visualização e análise', color: 'var(--gen)' },
          ].map(item => (
            <div key={item.label} className="bg-secondary rounded-lg px-3 py-2.5">
              <div className="font-semibold mb-0.5" style={{ color: item.color }}>{item.label}</div>
              <div className="text-muted-foreground">{item.desc}</div>
            </div>
          ))}
        </div>
      </Card>

      {/* Communication log */}
      <Card>
        <div className="px-5 pt-4 pb-2 border-b border-border">
          <SectionHeader>Log de Comunicação Recente</SectionHeader>
        </div>
        <div className="divide-y divide-border">
          {[
            { time: '14:32:07', event: 'Pacote recebido', records: 12, status: 'ok' },
            { time: '14:27:07', event: 'Pacote recebido', records: 12, status: 'ok' },
            { time: '14:22:07', event: 'Pacote recebido', records: 11, status: 'parcial' },
            { time: '14:17:07', event: 'Pacote recebido', records: 12, status: 'ok' },
            { time: '14:12:07', event: 'Timeout — sem resposta', records: 0, status: 'erro' },
            { time: '14:07:07', event: 'Pacote recebido', records: 12, status: 'ok' },
          ].map((row, i) => (
            <div key={i} className="flex items-center justify-between px-5 py-3 hover:bg-secondary text-[12px]">
              <span className="font-mono text-muted-foreground w-20">{row.time}</span>
              <span className={`flex-1 mx-4 ${row.status === 'erro' ? 'text-alert' : 'text-foreground/85'}`}>{row.event}</span>
              <span className="font-mono text-muted-foreground">{row.records > 0 ? `${row.records} registros` : '—'}</span>
              <span className={`ml-4 text-[11px] font-mono ${row.status === 'ok' ? 'text-gen' : row.status === 'parcial' ? 'text-irr' : 'text-alert'}`}>
                {row.status.toUpperCase()}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </Page>
  );
}
