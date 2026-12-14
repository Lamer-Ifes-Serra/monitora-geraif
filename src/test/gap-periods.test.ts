import { describe, expect, it } from 'vitest';
import { gapDuration, gapPeriod, gapsNeedScroll } from '@/lib/gap-periods';

describe('agrupamento de gaps por duração', () => {
  it('ativa rolagem somente acima de cinco lacunas', () => {
    expect(gapsNeedScroll(0)).toBe(false);
    expect(gapsNeedScroll(5)).toBe(false);
    expect(gapsNeedScroll(6)).toBe(true);
  });
  it('minutos: agrupa lacunas abaixo de uma hora', () => {
    expect(gapPeriod(1)).toBe('minutes');
    expect(gapPeriod(3)).toBe('minutes');
  });
  it('horas: começa em uma hora e termina antes de um dia', () => {
    expect(gapPeriod(4)).toBe('hours');
    expect(gapPeriod(95)).toBe('hours');
  });
  it('dias: começa em um dia e termina antes de 30 dias', () => {
    expect(gapPeriod(96)).toBe('days');
    expect(gapPeriod(2879)).toBe('days');
  });
  it('meses: começa em 30 dias e termina antes de 365 dias', () => {
    expect(gapPeriod(2880)).toBe('months');
    expect(gapPeriod(35039)).toBe('months');
  });
  it('anos: começa em 365 dias', () => {
    expect(gapPeriod(35040)).toBe('years');
    expect(gapPeriod(70080)).toBe('years');
  });
  it('preserva a duração completa sem arredondar os blocos', () => {
    expect(gapDuration(1)).toBe('15 min');
    expect(gapDuration(6)).toBe('1 h 30 min');
    expect(gapDuration(2977)).toBe('1 mês 1 dia 15 min');
    expect(gapDuration(35040)).toBe('1 ano');
  });
});