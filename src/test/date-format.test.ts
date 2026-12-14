import { describe, it, expect } from 'vitest';
import { axisDate } from '@/lib/date-format';

describe('axisDate', () => {
  it('esconde o ano das datas diárias', () => expect(axisDate('01/10/2026')).toBe('01/10'));
  it('mantém anos isolados', () => expect(axisDate('2022')).toBe('2022'));
  it('mantém nomes de mês', () => expect(axisDate('Jan')).toBe('Jan'));
  it('não quebra com valor vazio', () => expect(axisDate(undefined)).toBe(''));
});
