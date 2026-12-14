import { describe, expect, it } from 'vitest';
import { weatherBounds } from '@/lib/weather-data';

describe('intervalos históricos dos quadros de qualidade', () => {
  it('Dia consulta somente 31/10/2026 no horário local', () => {
    expect(weatherBounds('day', '2026-10-31')).toEqual({ start: '2026-10-31T03:00:00.000Z', end: '2026-11-01T03:00:00.000Z' });
  });
  it('Semana inclui a semana inteira e não apenas o último dia medido', () => {
    expect(weatherBounds('week', '2026-10-31')).toEqual({ start: '2026-10-26T03:00:00.000Z', end: '2026-11-02T03:00:00.000Z' });
  });
  it('Mês inclui todos os registros de outubro de 2026', () => {
    expect(weatherBounds('month', '2026-10-31')).toEqual({ start: '2026-10-01T03:00:00.000Z', end: '2026-11-01T03:00:00.000Z' });
  });
  it('Ano inclui registros de qualquer mês de 2026', () => {
    expect(weatherBounds('year', '2026-10-31')).toEqual({ start: '2026-01-01T03:00:00.000Z', end: '2027-01-01T03:00:00.000Z' });
  });
  it('Todos não restringe consultas ao último dia nem ao ano selecionado', () => {
    expect(weatherBounds('all', '2026-10-31')).toEqual({ start: null, end: null });
  });
});