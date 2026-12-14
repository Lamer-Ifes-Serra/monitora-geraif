import { describe, expect, it } from 'vitest';
import { weatherIntegrity, type WeatherStat } from '@/lib/weather-data';

const stat = (received: number, valid: number): WeatherStat => ({ received, valid, mean: 100, min: 0, max: 800, sum: 5000 });

describe('integridade de recebimento meteorológico', () => {
  it('26/11/2026 tem 100% com 96 leituras, não 52,1% com 50 diurnas', () => {
    expect(weatherIntegrity(stat(96, 50), 96)).toEqual({ received: 96, missing: 0, availability: 100 });
  });
  it('usa recebimento também para o segundo GHI com 51 leituras diurnas', () => {
    expect(weatherIntegrity(stat(96, 51), 96).availability).toBe(100);
  });
  it('não declara valores zero noturnos como ausentes', () => {
    expect(weatherIntegrity(stat(96, 0), 96)).toEqual({ received: 96, missing: 0, availability: 100 });
  });
  it.each([['semana', 672, 336], ['mês', 2880, 1440], ['ano', 35040, 17520], ['todos', 70080, 35040]])('mantém recebimento independente de filtro diurno em %s', (_, received, daylight) => {
    expect(weatherIntegrity(stat(Number(received), Number(daylight)), Number(received)).availability).toBe(100);
  });
  it('continua mostrando valores realmente ausentes', () => {
    expect(weatherIntegrity(stat(72, 50), 96)).toEqual({ received: 72, missing: 24, availability: 75 });
  });
  it('período sem registros não tem percentual de disponibilidade', () => {
    expect(weatherIntegrity(undefined, 0).availability).toBeNull();
  });
});