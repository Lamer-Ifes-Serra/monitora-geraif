import { getDailySummary, getDayData, PLANT } from './simulatedData';
import { weekDates, type DateGranularity } from '@/components/DatePeriodSelector';

export const HISTORY_YEARS = [2022, 2023, 2024, 2025, 2026];

type HistoryPoint = {
  time: string;
  pac: number;
  pdc: number;
  energy: number;
  inv1Pac: number;
  inv2Pac: number;
  inv3Pac: number;
  inv4Pac: number;
  ghi1: number;
  ghi2: number;
  tamb: number;
  tmod: number;
  windSpeed: number;
  windDir: number;
};

const yearFactor = (year: number) => 0.91 + (year - 2022) * 0.023;

function fromSummary(time: string, date: string, energyMultiplier = 1): HistoryPoint {
  const summary = getDailySummary(date);
  const pac = summary.peakPac;
  return {
    time,
    pac,
    pdc: +(pac / 0.96).toFixed(2),
    energy: +(summary.totalEnergy * energyMultiplier).toFixed(1),
    inv1Pac: +(pac * 0.294).toFixed(2),
    inv2Pac: +(pac * 0.292).toFixed(2),
    inv3Pac: +(pac * 0.276).toFixed(2),
    inv4Pac: +(pac * 0.118).toFixed(2),
    ghi1: summary.peakGhi,
    ghi2: +(summary.peakGhi * 1.008).toFixed(1),
    tamb: summary.avgTamb,
    tmod: summary.maxTmod,
    windSpeed: +(2.2 + summary.cloudFactor * 1.8).toFixed(1),
    windDir: Math.round(75 + summary.cloudFactor * 65),
  };
}

export function getHistorySeries(granularity: DateGranularity, date: string): HistoryPoint[] {
  const [year = 2026, month = 1] = date.split('-').map(Number);
  if (granularity === 'day') {
    return getDayData(date).filter((_, index) => index % 6 === 0).map((point, index) => ({
      ...point,
      time: point.time,
      windSpeed: +(2.1 + Math.sin(index / 3) * 0.8 + point.ghi1 / 1000).toFixed(1),
      windDir: Math.round(85 + Math.sin(index / 4) * 35),
    }));
  }
  if (granularity === 'week') return weekDates(date).map(d => fromSummary(`${d.slice(8)}/${d.slice(5, 7)}`, d));
  if (granularity === 'month') {
    const count = new Date(year, month, 0).getDate();
    return Array.from({ length: count }, (_, index) => {
      const day = `${year}-${String(month).padStart(2, '0')}-${String(index + 1).padStart(2, '0')}`;
      return fromSummary(String(index + 1).padStart(2, '0'), day);
    });
  }
  if (granularity === 'year') {
    return Array.from({ length: 12 }, (_, index) => {
      const targetMonth = index + 1;
      const day = `${year}-${String(targetMonth).padStart(2, '0')}-15`;
      const point = fromSummary(new Date(year, index).toLocaleDateString('pt-BR', { month: 'short' }), day, new Date(year, targetMonth, 0).getDate());
      const factor = yearFactor(year);
      return { ...point, energy: +(point.energy * factor).toFixed(1), pac: +(point.pac * factor).toFixed(1), pdc: +(point.pdc * factor).toFixed(1) };
    });
  }
  return HISTORY_YEARS.map(targetYear => {
    const monthly = Array.from({ length: 12 }, (_, index) => fromSummary('', `${targetYear}-${String(index + 1).padStart(2, '0')}-15`, new Date(targetYear, index + 1, 0).getDate()));
    const factor = yearFactor(targetYear);
    const average = (key: keyof Pick<HistoryPoint, 'pac' | 'pdc' | 'ghi1' | 'ghi2' | 'tamb' | 'tmod' | 'windSpeed' | 'windDir'>) => monthly.reduce((sum, item) => sum + item[key], 0) / monthly.length;
    const pac = average('pac') * factor;
    return {
      time: String(targetYear),
      pac: +pac.toFixed(1),
      pdc: +(average('pdc') * factor).toFixed(1),
      energy: +(monthly.reduce((sum, item) => sum + item.energy, 0) * factor).toFixed(0),
      inv1Pac: +(pac * 0.294).toFixed(2),
      inv2Pac: +(pac * 0.292).toFixed(2),
      inv3Pac: +(pac * 0.276).toFixed(2),
      inv4Pac: +(pac * 0.118).toFixed(2),
      ghi1: +average('ghi1').toFixed(1),
      ghi2: +average('ghi2').toFixed(1),
      tamb: +average('tamb').toFixed(1),
      tmod: +average('tmod').toFixed(1),
      windSpeed: +average('windSpeed').toFixed(1),
      windDir: Math.round(average('windDir')),
    };
  });
}

export function normalizedInverterSeries(granularity: DateGranularity, date: string) {
  return getHistorySeries(granularity, date).map(point => ({
    time: point.time,
    inv1: point.inv1Pac / 35,
    inv2: point.inv2Pac / 35,
    inv3: point.inv3Pac / 35,
    inv4: point.inv4Pac / 14,
  }));
}

export function modelHistorySeries(granularity: DateGranularity, date: string) {
  return getHistorySeries(granularity, date).map((point, index) => {
    const modeled = point.pac * (0.985 + Math.sin(index * 1.7) * 0.025);
    return {
      time: point.time,
      measured: point.pac,
      modeled: +modeled.toFixed(2),
      residual: +(point.pac - modeled).toFixed(2),
      ghiMeasured: point.ghi1,
      poaModeled: +(point.ghi1 * 1.032).toFixed(1),
      tcellModeled: +(point.tamb + point.ghi1 / 38).toFixed(1),
      tamb: point.tamb,
    };
  });
}
