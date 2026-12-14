// All data is simulated for prototype purposes — not connected to real systems

export const PLANT = {
  name: 'IFES Serra — Usina Fotovoltaica',
  dcPower: 140.25,
  acPower: 119,
  modules: 425,
  modulePower: 330,
  tilt: 12,
  azimuth: 0,
  tempCoeff: -0.004,
  thermalModel: 'Faiman',
};

export const INVERTERS = [
  { id: 'INV01', nominalKw: 35, serial: '9035KMTS188W0071', model: 'ABB PVS-35', mppts: 4, stringsPerMppt: 3 },
  { id: 'INV02', nominalKw: 35, serial: '9035KMTS188W0070', model: 'ABB PVS-35', mppts: 4, stringsPerMppt: 3 },
  { id: 'INV03', nominalKw: 35, serial: '9035KMTS188W0064', model: 'ABB PVS-35', mppts: 4, stringsPerMppt: 3 },
  { id: 'INV04', nominalKw: 14, serial: '9014KDTU183W0137', model: 'ABB PVS-14', mppts: 2, stringsPerMppt: 3 },
];

function bell(t: number, peak: number, center: number, sigma: number) {
  return peak * Math.exp(-0.5 * Math.pow((t - center) / sigma, 2));
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

// Seeded pseudo-random — deterministic per date so the same date always shows the same data
function seededRand(seed: number, min: number, max: number) {
  const x = Math.sin(seed) * 10000;
  return min + (x - Math.floor(x)) * (max - min);
}

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

// Parse "YYYY-MM-DD" into a numeric seed
function dateSeed(dateStr: string): number {
  return dateStr.split('-').reduce((acc, p, i) => acc + parseInt(p) * (i === 0 ? 1 : i === 1 ? 400 : 600), 0);
}

// Day profile characteristics vary by date seed
function dayProfile(seed: number) {
  const cloudFactor = seededRand(seed * 3, 0.72, 1.0);   // 1 = clear sky, 0.72 = partly cloudy
  const peakGhi = 980 * cloudFactor;
  const solarNoon = seededRand(seed * 7, 11.6, 12.2);
  const ambBase = seededRand(seed * 11, 21, 27);
  return { peakGhi, solarNoon, ambBase, cloudFactor };
}

// Generate 5-minute time series from 05:00 to 19:00
export function generateDayTimeSeries(dateStr = '2026-10-01') {
  const seed = dateSeed(dateStr);
  const { peakGhi, solarNoon, ambBase } = dayProfile(seed);

  const series = [];
  const startH = 5;
  const endH = 19;
  const steps = Math.floor(((endH - startH) * 60) / 15);

  let energyAcc = 0;

  for (let i = 0; i <= steps; i++) {
    const totalMinutes = startH * 60 + i * 15;
    const h = totalMinutes / 60;
    const timeLabel = `${String(Math.floor(h)).padStart(2, '0')}:${String(totalMinutes % 60).padStart(2, '0')}`;

    const noise = seededRand(seed + i * 0.13, -12, 12);
    const ghi1 = clamp(bell(h, peakGhi, solarNoon, 2.6) + noise, 0, 1000);
    const ghi2 = clamp(ghi1 * seededRand(seed + i * 0.07, 0.97, 1.03) + seededRand(seed + i, -8, 8), 0, 1000);
    const tamb = clamp(ambBase + 9 * (1 - Math.exp(-0.3 * (h - 6))) - 3 * Math.exp(-0.5 * Math.pow(h - 16, 2)), ambBase - 1, ambBase + 14);
    const tmod = clamp(tamb + (ghi1 > 50 ? ghi1 / 38 : 0), tamb, 70);

    const effFactor = 1 - 0.004 * Math.max(0, tmod - 25);
    const pdc = clamp((ghi1 / 1000) * PLANT.dcPower * effFactor * seededRand(seed + i * 0.61, 0.97, 1.0), 0, PLANT.dcPower);
    const pac = clamp(pdc * seededRand(seed + i * 0.67, 0.955, 0.965), 0, PLANT.acPower);

    // Per-inverter power (slightly different, seeded)
    const inv1Pac = clamp(pac * 0.294 * seededRand(seed + i * 0.31, 0.99, 1.01), 0, 35);
    const inv2Pac = clamp(pac * 0.294 * seededRand(seed + i * 0.37, 0.98, 1.02), 0, 35);
    const inv3Pac = clamp(pac * 0.294 * seededRand(seed + i * 0.41, 0.97, 1.03), 0, 35);
    const inv4Pac = clamp(pac * 0.118 * seededRand(seed + i * 0.53, 0.99, 1.01), 0, 14);

    const deltaT = 15 / 60; // hours per interval
    energyAcc += i ? (pac + (series[i - 1]?.pac ?? 0)) / 2 * deltaT : 0;

    series.push({
      time: timeLabel,
      h,
      ghi1: +ghi1.toFixed(1),
      ghi2: +ghi2.toFixed(1),
      tamb: +tamb.toFixed(1),
      tmod: +tmod.toFixed(1),
      pdc: +pdc.toFixed(2),
      pac: +pac.toFixed(2),
      inv1Pac: +inv1Pac.toFixed(2),
      inv2Pac: +inv2Pac.toFixed(2),
      inv3Pac: +inv3Pac.toFixed(2),
      inv4Pac: +inv4Pac.toFixed(2),
      energy: +energyAcc.toFixed(3),
    });
  }
  return series;
}

// Cache keyed by date string
const _dayCache: Record<string, ReturnType<typeof generateDayTimeSeries>> = {};
export function getDayData(dateStr = '2026-10-01') {
  if (!_dayCache[dateStr]) {
    _dayCache[dateStr] = generateDayTimeSeries(dateStr);
  }
  return _dayCache[dateStr];
}

// 15-minute meteorological data (subset of day data)
export function getMetData(dateStr = '2026-10-01') {
  return getDayData(dateStr);
}

// Daily summary for a given date (used by Overview date picker)
export function getDailySummary(dateStr: string) {
  const seed = dateSeed(dateStr);
  const { peakGhi, cloudFactor, ambBase } = dayProfile(seed);
  const data = getDayData(dateStr);
  const totalEnergy = data[data.length - 1]?.energy ?? 0;
  const peakPac = Math.max(...data.map(d => d.pac));
  const avgGhi = data.reduce((a, d) => a + d.ghi1, 0) / data.length;
  const maxTmod = Math.max(...data.map(d => d.tmod));
  const pr = clamp(seededRand(seed * 5, 0.793, 0.822), 0.78, 0.84);
  const availability = clamp(seededRand(seed * 9, 97.5, 99.5), 97, 100);
  const peakGhiVal = peakGhi;
  const inv3Warning = seededRand(seed * 17, 0, 1) > 0.6;
  return {
    totalEnergy: +totalEnergy.toFixed(1),
    peakPac: +peakPac.toFixed(1),
    peakGhi: +peakGhiVal.toFixed(0),
    avgTamb: +(ambBase + 6).toFixed(1),
    maxTmod: +maxTmod.toFixed(1),
    pr: +pr.toFixed(3),
    availability: +availability.toFixed(1),
    cloudFactor: +cloudFactor.toFixed(2),
    inv3Warning,
    yf: +(totalEnergy / 140.25).toFixed(2),
    yr: +(avgGhi * 14 / 1000).toFixed(2),
    cf: +(totalEnergy / (119 * 14)).toFixed(3),
  };
}

// Current snapshot (latest data point around 14:30)
export const CURRENT = {
  time: '14:32',
  pac: 87.4,
  pdc: 91.8,
  energy: 512.6,
  ghi: 718,
  ghi2: 724,
  tamb: 32.4,
  tmod: 52.1,
  windSpeed: 3.2,
  windDir: 112,
  humidity: 58,
  pressure: 1013,
  precipitation: 0,
  inv1Pac: 25.7,
  inv2Pac: 25.4,
  inv3Pac: 23.1,
  inv4Pac: 10.3,
  pr: 0.814,
  yf: 3.66,
  yr: 4.49,
  cf: 0.340,
  availability: 98.7,
  specificEnergy: 3.66,
};

// Monthly data for last 12 months
export const MONTHLY = [
  { month: 'Out/25', energy: 14820, ghi: 5820, pr: 0.804, yf: 105.6, availability: 99.1 },
  { month: 'Nov/25', energy: 15640, ghi: 6140, pr: 0.807, yf: 111.4, availability: 98.8 },
  { month: 'Dez/25', energy: 16200, ghi: 6380, pr: 0.809, yf: 115.5, availability: 99.2 },
  { month: 'Jan/26', energy: 15980, ghi: 6290, pr: 0.803, yf: 113.9, availability: 98.5 },
  { month: 'Fev/26', energy: 13920, ghi: 5480, pr: 0.806, yf: 99.2, availability: 99.0 },
  { month: 'Mar/26', energy: 12840, ghi: 5020, pr: 0.812, yf: 91.5, availability: 99.3 },
  { month: 'Abr/26', energy: 11460, ghi: 4480, pr: 0.812, yf: 81.7, availability: 99.4 },
  { month: 'Mai/26', energy: 10120, ghi: 3960, pr: 0.809, yf: 72.1, availability: 99.1 },
  { month: 'Jun/26', energy: 9480, ghi: 3710, pr: 0.811, yf: 67.6, availability: 99.5 },
  { month: 'Jul/26', energy: 10240, ghi: 4000, pr: 0.812, yf: 73.0, availability: 99.2 },
  { month: 'Ago/26', energy: 11980, ghi: 4690, pr: 0.810, yf: 85.4, availability: 98.9 },
  { month: 'Set/26', energy: 13420, ghi: 5260, pr: 0.809, yf: 95.7, availability: 98.7 },
];

// Baseline 2022 monthly data (reference year for M&V)
export const BASELINE_2022 = [
  { month: 'Jan', energy: 15620 }, { month: 'Fev', energy: 13680 },
  { month: 'Mar', energy: 12540 }, { month: 'Abr', energy: 11020 },
  { month: 'Mai', energy: 9820 },  { month: 'Jun', energy: 9140 },
  { month: 'Jul', energy: 9980 },  { month: 'Ago', energy: 11640 },
  { month: 'Set', energy: 13080 }, { month: 'Out', energy: 14420 },
  { month: 'Nov', energy: 15180 }, { month: 'Dez', energy: 15840 },
];

// Inverter status
export const INV_STATUS = [
  { id: 'INV01', status: 'normal', pac: 25.7, pdc: 27.1, energy: 150.4, yield: 4.30, pr: 0.820, tempC: 38, lastComm: '14:32:05', vdc: 718, idc: 37.7, vac: 219.4, iac: 118.2, freq: 59.97, isol: '>1MΩ' },
  { id: 'INV02', status: 'normal', pac: 25.4, pdc: 26.8, energy: 148.8, yield: 4.25, pr: 0.818, tempC: 40, lastComm: '14:32:05', vdc: 721, idc: 37.2, vac: 220.1, iac: 116.8, freq: 60.01, isol: '>1MΩ' },
  { id: 'INV03', status: 'warning', pac: 23.1, pdc: 24.6, energy: 141.2, yield: 4.03, pr: 0.791, tempC: 42, lastComm: '14:27:05', vdc: 709, idc: 34.7, vac: 218.9, iac: 107.2, freq: 59.98, isol: '>1MΩ' },
  { id: 'INV04', status: 'normal', pac: 10.3, pdc: 10.9, energy: 60.8, yield: 4.34, pr: 0.824, tempC: 35, lastComm: '14:32:05', vdc: 716, idc: 15.2, vac: 220.3, iac: 47.4, freq: 60.00, isol: '>1MΩ' },
];

// MPPT and String data for each inverter
function makeStringData(nomKw: number, mpptCount: number) {
  const mppts = [];
  for (let m = 1; m <= mpptCount; m++) {
    const strings = [];
    for (let s = 1; s <= 3; s++) {
      const stIdx = (m - 1) * 3 + s;
      const isAnomaly = (m === 2 && s === 3 && nomKw === 35);
      const isNoData = (m === 4 && s === 3 && mpptCount === 4);
      const pow = isAnomaly ? rand(0.8, 1.1) : isNoData ? 0 : rand(2.4, 2.9) * (nomKw / 35);
      strings.push({
        id: `PV${stIdx}`,
        status: isAnomaly ? 'anomaly' : isNoData ? 'nodata' : 'normal',
        power: isNoData ? null : +pow.toFixed(2),
        voltage: isNoData ? null : +(rand(380, 420)).toFixed(1),
        current: isNoData ? null : +(pow / (rand(380, 420) / 1000)).toFixed(2),
      });
    }
    const mpptPow = strings.reduce((a, s) => a + (s.power || 0), 0);
    mppts.push({
      id: `MPPT${m}`,
      power: +mpptPow.toFixed(2),
      voltage: +(rand(380, 420)).toFixed(1),
      current: +(mpptPow / (rand(380, 420) / 1000)).toFixed(2),
      strings,
    });
  }
  return mppts;
}

export const STRING_DATA: Record<string, ReturnType<typeof makeStringData>> = {
  INV01: makeStringData(35, 4),
  INV02: makeStringData(35, 4),
  INV03: makeStringData(35, 4),
  INV04: makeStringData(14, 2),
};

// Alarm data
export const ALARMS = [
  { date: '2026-10-01', id: 'A001', equipment: 'INV03', type: 'Comunicação', severity: 'warning', description: 'Comunicação intermitente — 3 falhas nos últimos 60 min', start: '12:45', end: null, status: 'ativo', duration: '1h 47min' },
  { date: '2026-10-01', id: 'A002', equipment: 'INV01', type: 'Desempenho', severity: 'info', description: 'Potência AC abaixo da referência do grupo por intervalo de 15 min', start: '10:20', end: '10:35', status: 'resolvido', duration: '15min' },
  { date: '2026-10-01', id: 'A003', equipment: 'Est. Meteorológica', type: 'Comunicação', severity: 'info', description: 'Comunicação restabelecida após interrupção de 8 minutos', start: '08:12', end: '08:20', status: 'resolvido', duration: '8min' },
  { date: '2026-10-01', id: 'A004', equipment: 'INV01 — MPPT2 PV6', type: 'String PV', severity: 'warning', description: 'Corrente de string 30% abaixo das strings adjacentes do mesmo MPPT', start: '09:30', end: null, status: 'ativo', duration: '5h 2min' },
  { date: '2026-10-01', id: 'A005', equipment: 'INV04', type: 'Temperatura', severity: 'info', description: 'Temperatura do inversor acima de 60°C por 5 minutos consecutivos', start: '13:00', end: '13:05', status: 'resolvido', duration: '5min' },
];

// Data quality summary
export const DATA_QUALITY = {
  totalRecords: 18432,
  valid: 17840,
  missing: 312,
  suspect: 180,
  estimated: 60,
  outOfRange: 28,
  sensorFailure: 12,
  gaps: [
    { start: '08:12', end: '08:20', duration: '8 min', records: 2, reason: 'Falha de comunicação' },
    { start: '2026-09-15 14:00', end: '2026-09-15 14:45', duration: '45 min', records: 9, reason: 'Manutenção programada' },
    { start: '2026-09-02 00:00', end: '2026-09-02 02:00', duration: '2 h', records: 24, reason: 'Reinicialização do datalogger' },
  ],
};

// Datalogger info
export const DATALOGGER = {
  pn: 'I0718330248133',
  type: 'Wi-Fi Plug07',
  firmware: '1.8.1.0',
  baudRate: 9600,
  acquisitionInterval: 900,
  communication: 'Wi-Fi',
  status: 'normal',
  lastComm: '14:32:07',
  signalStrength: -58,
  signalQuality: 'Bom',
  recordsReceived: 18120,
  recordsMissing: 312,
  availability: 98.3,
};

// Model comparison data
export function getModelData() {
  return getDayData().map(d => ({
    time: d.time,
    measured: d.pac,
    modeled: +(d.pac * rand(0.96, 1.05)).toFixed(2),
    ghiMeasured: d.ghi1,
    poaModeled: +(d.ghi1 * 1.032).toFixed(1),
    tcellModeled: +(d.tamb + d.ghi1 / 38).toFixed(1),
    tamb: d.tamb,
  }));
}

// Comparative analysis — normalized power over day
export function getComparativeData() {
  return getDayData().filter((_, i) => i % 6 === 0).map(d => ({
    time: d.time,
    inv1: d.inv1Pac > 0.5 ? +(d.inv1Pac / 35).toFixed(3) : 0,
    inv2: d.inv2Pac > 0.5 ? +(d.inv2Pac / 35).toFixed(3) : 0,
    inv3: d.inv3Pac > 0.5 ? +(d.inv3Pac / 35).toFixed(3) : 0,
    inv4: d.inv4Pac > 0.5 ? +(d.inv4Pac / 14).toFixed(3) : 0,
  }));
}
