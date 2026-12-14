import { Children, cloneElement, isValidElement, useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { ResponsiveContainer as RechartsContainer, XAxis } from 'recharts';
import { Maximize2, RotateCcw } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useWheelZoom } from '@/hooks/use-wheel-zoom';

type Props = {
  width?: number | `${number}%`;
  height?: number | `${number}%`;
  children: ReactElement<{ data?: unknown[] }>;
  title?: string;
};

const MIN_LABEL_PX = 46;

/** Ajusta a densidade do eixo X à largura real do gráfico: em cartões estreitos
 *  mostra menos rótulos (ritmo uniforme); na visão expandida mantém o padrão completo. */
function fitXAxis(node: ReactNode, width: number, count: number): ReactNode {
  if (!width) return node;
  return Children.map(node, child => {
    if (!isValidElement(child) || child.type !== XAxis) return child;
    const props = child.props as { ticks?: unknown[]; interval?: unknown };
    const plot = Math.max(width - 60, 100);
    if (Array.isArray(props.ticks) && props.ticks.length) {
      const stride = Math.max(1, Math.ceil((props.ticks.length * MIN_LABEL_PX) / plot));
      return stride === 1 ? child : cloneElement(child as ReactElement<{ ticks?: unknown[] }>, { ticks: props.ticks.filter((_, i) => i % stride === 0) });
    }
    if (typeof props.interval === 'number' && count > 0) {
      const stride = Math.max(props.interval + 1, Math.ceil((count * MIN_LABEL_PX) / plot));
      return cloneElement(child as ReactElement<{ interval?: number }>, { interval: stride - 1 });
    }
    return child;
  });
}

function ZoomableChart({ chart, height, className }: { chart: ReactElement<{ data?: unknown[] }>; height: number | `${number}%`; className?: string }) {
  const zoom = useWheelZoom(chart.props.data);
  const [width, setWidth] = useState(0);
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = box;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e?.contentRect.width ?? 0));
    ro.observe(el);
    return () => ro.disconnect();
  }, [box]);
  const data = chart.props.data ? (zoom.visible ?? []) : undefined;
  const fitted = cloneElement(chart as ReactElement<{ data?: unknown[]; children?: ReactNode }>, {
    ...(data ? { data } : {}),
    children: fitXAxis((chart.props as { children?: ReactNode }).children, width, data?.length ?? 0),
  });
  return (
    <div ref={n => { zoom.ref(n); setBox(n); }} className={`relative ${className ?? ''}`} title={chart.props.data ? 'Role o mouse sobre o gráfico para ampliar' : undefined}>
      {zoom.zoomed && (
        <button type="button" onClick={zoom.reset} className="absolute right-2 top-0 z-10 flex items-center gap-1 rounded border border-border bg-card px-1.5 py-0.5 text-[11px] text-muted-foreground hover:text-foreground">
          <RotateCcw className="size-3" /> Redefinir zoom
        </button>
      )}
      <RechartsContainer width="100%" height={height}>
        {fitted}
      </RechartsContainer>
    </div>
  );
}

/** Drop-in replacement for recharts ResponsiveContainer with wheel zoom and an expanded view. */
export function ResponsiveContainer({ width = '100%', height = 200, children, title = 'Visualização expandida' }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <div className="group relative" style={{ width }}>
      <div className="mb-2 flex h-8 items-center justify-end">
        <Button type="button" variant="outline" size="icon" onClick={() => setOpen(true)} aria-label="Expandir gráfico" title="Expandir gráfico" className="size-8 shrink-0 border-border bg-card text-muted-foreground hover:text-foreground">
          <Maximize2 className="size-3.5" />
        </Button>
      </div>
      <ZoomableChart chart={children} height={height} />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[92vw] w-[92vw] sm:max-w-[92vw]">
          <DialogTitle className="text-sm font-medium text-muted-foreground">{title}</DialogTitle>
          {open && <ZoomableChart chart={children} height="100%" className="h-[72vh] w-full" />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
