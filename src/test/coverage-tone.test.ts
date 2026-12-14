import { describe, expect, it } from 'vitest';
import { coverageLabel, coverageTone, stringTone } from '@/lib/coverage-tone';

describe('faixas de recebimento de dados', () => {
  it('marca como completo tudo a partir de 95% dos blocos', () => {
    expect(coverageTone(40, 42)).toBe('gen'); // 95,2%
    expect(coverageTone(42, 42)).toBe('gen');
  });
  it('marca como parcial (laranja) entre 80% e menos de 95%', () => {
    expect(coverageTone(34, 42)).toBe('irr'); // 80,9%
    expect(coverageTone(39, 42)).toBe('irr'); // 92,9%
    expect(coverageTone(33, 42)).toBe('alert'); // 78,6% sai da faixa laranja
  });
  it('marca como incompleto abaixo de 80% e sem dados quando não há espera', () => {
    expect(coverageTone(0, 42)).toBe('alert');
    expect(coverageTone(10, 0)).toBe('muted');
  });
  it('mantém string sem nenhuma leitura em cinza, não em vermelho', () => {
    expect(stringTone(false, 0, 42)).toBe('muted');
    expect(stringTone(true, 20, 42)).toBe('alert');
    expect(stringTone(true, 38, 42)).toBe('irr');
  });
  it('nomeia cada faixa na tela', () => {
    expect(coverageLabel('gen')).toBe('completo');
    expect(coverageLabel('irr')).toBe('parcial');
    expect(coverageLabel('alert')).toBe('incompleto');
    expect(coverageLabel('muted')).toBe('sem dados');
  });
});
