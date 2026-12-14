import { describe, expect, it } from 'vitest';
import { AC_VARS, acReceiptText, acValueText } from '@/lib/ac-vars';
import { AC_VAR_KEYS } from '@/lib/inverter.functions';

describe('recebimento das variáveis AC', () => {
  it('sem base de comparação mostra traço', () => {
    expect(acReceiptText(0, 0)).toBe('—');
  });
  it('variável que não enviou nenhuma leitura mostra 00.0%', () => {
    expect(acReceiptText(19173, 0)).toBe('00.0%');
  });
  it('recebimento parcial vem com uma casa decimal', () => {
    expect(acReceiptText(1000, 999)).toBe('99.9%');
    expect(acReceiptText(1000, 1000)).toBe('100.0%');
  });
  it('valor sem leitura mostra traço, com leitura vem com unidade', () => {
    expect(acValueText(null, 2, 'kW')).toBe('—');
    expect(acValueText(12.5, 2, 'kW')).toBe('12,50 kW');
  });
  it('a lista de variáveis cobre todas as chaves devolvidas pela consulta', () => {
    expect(AC_VARS.map(v => v.key).sort()).toEqual([...AC_VAR_KEYS].sort());
  });
});
