/** Destaque de hover limitado à largura da barra (evita caixa enorme em gráficos de poucas barras). */
export function BarCursor({ x = 0, y = 0, width = 0, height = 0 }: { x?: number; y?: number; width?: number; height?: number }) {
  const w = Math.min(width, 64);
  return <rect x={x + (width - w) / 2} y={y} width={w} height={height} fill="var(--muted)" opacity={0.3} rx={2} />;
}
