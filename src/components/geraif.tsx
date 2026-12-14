import type { ReactNode } from "react";
import { Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { metricDescriptions } from '@/lib/metric-descriptions';

export function InfoTip({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return <Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild><Button type="button" variant="ghost" size="icon" className="ml-1 h-5 w-5 shrink-0 align-middle" aria-label="Informação" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}><Info className="h-3 w-3" /></Button></PopoverTrigger><PopoverContent side="top" className="w-auto max-w-72 p-2.5 text-xs normal-case font-normal leading-relaxed">{text}</PopoverContent></Popover>;
}

const STATUS_CFG = {
  normal: { label: "Normal", cls: "bg-gen/10 text-gen border-gen/30" },
  warning: { label: "Atenção", cls: "bg-alert/10 text-alert border-alert/30" },
  critical: { label: "Crítico", cls: "bg-crit/10 text-crit border-crit/30" },
  offline: { label: "Offline", cls: "bg-muted text-muted-foreground border-border" },
  nodata: { label: "Sem dados", cls: "bg-muted text-muted-foreground border-border" },
  anomaly: { label: "Possível anomalia", cls: "bg-alert/10 text-alert border-alert/30" },
  info: { label: "Info", cls: "bg-data/10 text-data border-data/30" },
};

export function StatusBadge({ status }: { status: keyof typeof STATUS_CFG | string }) {
  const { label, cls } = STATUS_CFG[status as keyof typeof STATUS_CFG] ?? STATUS_CFG.nodata;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${cls}`}>
      <span className="relative flex h-1.5 w-1.5">
        {status === "normal" && <span className="absolute inset-0 rounded-full bg-current animate-ping-soft" />}
        <span className="relative h-1.5 w-1.5 rounded-full bg-current" />
      </span>
      {label}
    </span>
  );
}

const COLOR = {
  green: "text-gen", red: "text-crit", purple: "text-purple", amber: "text-irr", cyan: "text-data", orange: "text-alert",
  txt: "text-foreground", dim: "text-foreground/85",
} as const;

export function MetricCard({ label, value, unit, sub, color = "txt", tooltip, trend, trendLabel = "vs período anterior" }: {
  label: string; value: React.ReactNode; unit?: string; sub?: string; color?: string; tooltip?: string; trend?: number | null | undefined; trendLabel?: string;
}) {
  const c = (color in COLOR ? color : "txt") as keyof typeof COLOR;
  const description = tooltip ?? metricDescriptions[label] ?? sub;
  return (
    <div className="metric-surface card-hover relative overflow-hidden rounded-xl border border-border bg-card px-4 py-3.5">
      <div className="mb-1 flex min-h-6 items-start justify-between gap-1 text-[10.5px] font-semibold uppercase text-muted-foreground"><span>{label}</span>{description && <InfoTip text={description} />}</div>
      <div className={`flex flex-wrap items-baseline gap-x-1 gap-y-0.5 font-mono text-[20px] font-medium leading-tight ${COLOR[c]}`}>
        <span className="min-w-0 break-all">{value}</span>
        {unit && <span className="shrink-0 whitespace-nowrap text-xs font-normal text-muted-foreground">{unit}</span>}
      </div>
      {sub && <div className="mt-1 text-[11px] text-muted-foreground">{sub}</div>}
      {trend != null && Number.isFinite(trend) && (
        <div className={`mt-1.5 flex items-center gap-1 text-[10.5px] ${Math.abs(trend) < 0.5 ? "text-muted-foreground" : trend > 0 ? "text-gen" : "text-crit"}`} title={trendLabel}>
          <span className="font-mono">{Math.abs(trend) < 0.5 ? "→" : trend > 0 ? "▲" : "▼"} {trend > 0 ? "+" : ""}{trend.toFixed(1)}%</span>
          <span className="truncate text-muted-foreground">{trendLabel}</span>
        </div>
      )}
    </div>
  );
}

export function SectionHeader({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <h2 className={`mb-3 font-display text-[12px] font-semibold uppercase tracking-[0.16em] text-muted-foreground ${className}`}>{children}</h2>;
}

export function TabBar({ tabs, active, onChange }: {
  tabs: { id: string; label: string }[]; active: string; onChange: (id: string) => void;
}) {
  return (
    <div className="flex w-fit flex-wrap gap-1 rounded-xl border border-border bg-card p-1">
      {tabs.map((t) => (
        <Button variant="ghost" aria-pressed={active === t.id} key={t.id} onClick={() => onChange(t.id)}
          className={`rounded-lg px-3 py-1.5 text-[12px] font-medium transition-all duration-200 ${
            active === t.id ? "bg-secondary text-foreground shadow-glow" : "text-muted-foreground hover:text-foreground"
          }`}>
          {t.label}
        </Button>
      ))}
    </div>
  );
}

export function PeriodFilter({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const periods = ["Hoje", "7 dias", "30 dias", "6 meses", "1 ano"];
  return <TabBar tabs={periods.map((p) => ({ id: p, label: p }))} active={value} onChange={onChange} />;
}

export function Page({ children }: { children: ReactNode }) {
  return <div className="space-y-6 p-4 md:p-6">{children}</div>;
}

export function Card({ children, className = "", onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  return <div onClick={onClick} className={`rounded-xl border border-border bg-card ${className}`}>{children}</div>;
}

export function DataTag({ type }: { type: "medido" | "tratado" | "modelado" | "estimado" }) {
  const cfg = {
    medido: { label: "DADO MEDIDO", cls: "bg-data/10 text-data border-data/30" },
    tratado: { label: "DADO TRATADO", cls: "bg-purple/10 text-purple border-purple/30" },
    modelado: { label: "DADO MODELADO", cls: "bg-gen/10 text-gen border-gen/30" },
    estimado: { label: "ESTIMADO", cls: "bg-alert/10 text-alert border-alert/30" },
  }[type];
  return <span className={`inline-block rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase ${cfg.cls}`}>{cfg.label}</span>;
}

export function QualityTag({ state }: { state: string }) {
  const map: Record<string, string> = {
    VALID: "bg-gen/10 text-gen border-gen/30",
    MISSING: "bg-muted text-muted-foreground border-border",
    SUSPEITO: "bg-alert/10 text-alert border-alert/30",
    ESTIMATED: "bg-purple/10 text-purple border-purple/30",
    OUT_OF_RANGE: "bg-crit/10 text-crit border-crit/30",
    SENSOR_FAILURE: "bg-crit/10 text-crit border-crit/30",
  };
  return <span className={`inline-block rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase ${map[state] ?? map["MISSING"]}`}>{state}</span>;
}

export function TagFilter({ tags, active, onToggle, onClear, label = "Filtros rápidos" }: {
  tags: { id: string; label: string; count?: number }[]; active: string[]; onToggle: (id: string) => void; onClear: () => void; label?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={label}>
      <span className="mr-1 text-[11px] text-muted-foreground">{label}:</span>
      {tags.map((t) => {
        const on = active.includes(t.id);
        return (
          <button key={t.id} type="button" aria-pressed={on} onClick={() => onToggle(t.id)}
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${on ? "border-gen/50 bg-gen/15 text-gen" : "border-border bg-card text-muted-foreground hover:text-foreground"}`}>
            #{t.label}{t.count != null && <span className="ml-1 font-mono opacity-70">{t.count}</span>}
          </button>
        );
      })}
      {active.length > 0 && <button type="button" onClick={onClear} className="ml-1 text-[11px] text-data hover:underline">Limpar</button>}
    </div>
  );
}
