/** Faixas de recebimento de dados: completo (verde), parcial (laranja), incompleto (vermelho), sem dados (cinza). */
export type CoverageTone = 'gen' | 'irr' | 'alert' | 'muted';

/** Tom conforme o percentual de blocos recebidos: ≥95% completo, 80% a <95% parcial, <80% incompleto. */
export const coverageTone = (received: number, expected: number): CoverageTone => {
  if (!(expected > 0)) return 'muted';
  const pct = (received / expected) * 100;
  return pct >= 95 ? 'gen' : pct >= 80 ? 'irr' : 'alert';
};

/** Tom de uma string: sem nenhuma leitura fica cinza; com leitura segue as faixas de recebimento. */
export const stringTone = (hasData: boolean, received: number, expected: number): CoverageTone =>
  hasData ? coverageTone(received, expected) : 'muted';

export const coverageLabel = (tone: CoverageTone): string =>
  tone === 'gen' ? 'completo' : tone === 'irr' ? 'parcial' : tone === 'alert' ? 'incompleto' : 'sem dados';

export const toneText: Record<CoverageTone, string> = {
  gen: 'text-gen',
  irr: 'text-irr',
  alert: 'text-alert',
  muted: 'text-muted-foreground',
};

export const toneChip: Record<CoverageTone, string> = {
  gen: 'bg-gen/20 text-gen',
  irr: 'bg-irr/20 text-irr',
  alert: 'bg-alert/20 text-alert',
  muted: 'bg-muted text-muted-foreground',
};
