import type { ReactNode } from 'react';

/**
 * Cartão de interação dos gráficos.
 * Cada linha traz o valor da medição na cor da própria variável,
 * para que o número dialogue com a barra/linha correspondente no gráfico.
 */
export type TooltipEntry = {
  name?: string | number;
  value?: unknown;
  color?: string;
  stroke?: string;
  fill?: string;
  dataKey?: string | number;
  payload?: Record<string, unknown>;
};

export function ChartTooltip({
  active,
  payload,
  label,
  formatter,
  colorFor,
  labelFormatter,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: unknown;
  formatter?: (value: number, name: string, entry: TooltipEntry) => [unknown, unknown];
  /** Cor do valor quando ela não vem da série (ex.: barras coloridas por faixa). */
  colorFor?: (entry: TooltipEntry) => string | undefined;
  labelFormatter?: (label: unknown) => ReactNode;
}) {
  if (!active || !payload?.length) return null;

  const title = labelFormatter
    ? labelFormatter(label)
    : label == null || label === ''
      ? null
      : String(label);

  return (
    <div className="min-w-[9rem] rounded-[6px] bg-popover px-2.5 py-2 text-[12px] shadow-lg">
      {title != null && <div className="mb-1 font-mono text-muted-foreground">{title}</div>}
      {payload.map((entry, i) => {
        const raw = typeof entry.value === 'number' ? entry.value : Number(entry.value);
        const name = String(entry.name ?? entry.dataKey ?? '');
        const [shownValue, shownName] =
          formatter && Number.isFinite(raw) ? formatter(raw, name, entry) : [entry.value == null ? '—' : String(entry.value), name];
        const color =
          colorFor?.(entry) ?? entry.color ?? entry.stroke ?? entry.fill ?? 'var(--foreground)';
        return (
          <div key={i} className="flex items-baseline gap-1.5 leading-5">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: color }} />
            <span className="text-muted-foreground">{String(shownName)}</span>
            <span className="ml-auto pl-3 font-mono" style={{ color }}>
              {String(shownValue)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
