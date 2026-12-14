import type { AcVarKey } from '@/lib/inverter.functions';
import { formatWeather } from '@/lib/weather-data';

/** Variáveis AC e de segurança aferidas na telemetria dos inversores, com unidade e precisão de exibição. */
export const AC_VARS: { key: AcVarKey; label: string; unit: string; digits: number }[] = [
  { key: 'power', label: 'Potência ativa', unit: 'kW', digits: 2 },
  { key: 'ia', label: 'Corrente fase A', unit: 'A', digits: 2 },
  { key: 'ib', label: 'Corrente fase B', unit: 'A', digits: 2 },
  { key: 'ic', label: 'Corrente fase C', unit: 'A', digits: 2 },
  { key: 'temp', label: 'Temperatura interna', unit: '°C', digits: 1 },
  { key: 'reactive', label: 'Potência reativa', unit: 'kvar', digits: 2 },
  { key: 'insulation', label: 'Resistência de isolamento', unit: 'kΩ', digits: 1 },
  { key: 'leakage', label: 'Corrente de fuga', unit: 'A', digits: 2 },
];

/** Texto do recebimento: "—" sem base de comparação e "00.0%" quando nenhuma leitura chegou. */
export const acReceiptText = (total: number, got: number): string =>
  total <= 0 ? '—' : got === 0 ? '00.0%' : `${(got / total * 100).toFixed(1)}%`;

/** Valor com unidade, ou traço quando a variável não tem leitura no período. */
export const acValueText = (value: number | null, digits: number, unit: string): string =>
  value === null || !Number.isFinite(value) ? '—' : `${formatWeather(value, digits)} ${unit}`;
