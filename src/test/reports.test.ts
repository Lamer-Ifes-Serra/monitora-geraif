import { describe, expect, it } from 'vitest';
import { toCsv } from '@/lib/reports';

describe('exportação CSV de relatórios', () => {
  it('usa ponto e vírgula como separador e vírgula decimal', () => {
    const csv = toCsv({ columns: [{ key: 'd', label: 'Data' }, { key: 'e', label: 'Energia (kWh)' }], rows: [{ d: '01/10/2026', e: 512.35 }] });
    expect(csv).toBe('Data;Energia (kWh)\r\n01/10/2026;512,35');
  });
  it('deixa células sem leitura vazias', () => {
    expect(toCsv({ columns: [{ key: 'a', label: 'A' }], rows: [{ a: null }] })).toBe('A\r\n');
  });
});
