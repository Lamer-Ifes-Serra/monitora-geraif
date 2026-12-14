/** Rótulo do eixo dos gráficos: data sem o ano (01/10/2026 → 01/10).
 *  Anos isolados ("2022") e nomes de mês ("Jan") permanecem intactos. */
export function axisDate(value: unknown): string {
  const v = String(value ?? '');
  return /^\d{2}\/\d{2}\/\d{4}$/.test(v) ? v.slice(0, 5) : v;
}

/** Intervalo uniforme de rótulos no eixo X: até 14 barras mostra todas;
 *  acima disso mostra um rótulo a cada 2 dias (ritmo constante, sem blocos colados). */
export function axisInterval(count: number): number {
  return count > 14 ? 1 : 0;
}

/** Padrão do eixo X para curvas diárias (15 min): apenas horários cheios,
 *  a cada `step` horas (padrão 2h), extraídos dos próprios dados. */
export function hourTicks(rows: readonly Record<string, unknown>[], key = 'time', step = 2): string[] {
  const out: string[] = [];
  for (const r of rows) {
    const v = String(r[key] ?? '');
    const m = /^(\d{2}):00$/.exec(v);
    if (m && Number(m[1]) % step === 0 && !out.includes(v)) out.push(v);
  }
  return out;
}
