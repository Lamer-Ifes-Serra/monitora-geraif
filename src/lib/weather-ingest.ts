/**
 * Processador das leituras da estação meteorológica (arquivos TXT do datalogger).
 *
 * Formato: 60 campos separados por vírgula.
 *  1 estação · 2 frequência · 3 data UTC · 4 hora UTC · 5–60 medidas
 *
 * Regra de sensores (definida pela equipe):
 *  - valores NEGATIVOS são gravados como NULL (sem dado);
 *  - zero é valor válido;
 *  - exceção: radiação solar líquida (net_rad) negativa à NOITE é legítima
 *    (balanço de onda longa) e é mantida; negativa de dia vira NULL.
 */

export interface WeatherReadingInsert {
  station: string;
  frequency: string;
  reading_date: string;
  reading_time: string;
  reading_at: string;
  source_file: string | null;
  internal_temp: number | null;
  pressure_inst: number | null;
  pressure_avg: number | null;
  pressure_max: number | null;
  pressure_min: number | null;
  air_temp_inst: number | null;
  air_temp_avg: number | null;
  air_temp_max: number | null;
  air_temp_min: number | null;
  humidity_inst: number | null;
  humidity_avg: number | null;
  humidity_max: number | null;
  humidity_min: number | null;
  ghi_pyra_inst: number | null;
  ghi_pyra_avg: number | null;
  ghi_pyra_max: number | null;
  ghi_pyra_min: number | null;
  ghi_net_inst: number | null;
  ghi_net_avg: number | null;
  ghi_net_max: number | null;
  ghi_net_min: number | null;
  reflected_inst: number | null;
  reflected_avg: number | null;
  reflected_max: number | null;
  reflected_min: number | null;
  ir_inst: number | null;
  ir_avg: number | null;
  ir_max: number | null;
  ir_min: number | null;
  spf_inst: number | null;
  spf_avg: number | null;
  spf_max: number | null;
  spf_min: number | null;
  net_rad_inst: number | null;
  net_rad_avg: number | null;
  net_rad_max: number | null;
  net_rad_min: number | null;
  ntc_temp_inst: number | null;
  ntc_temp_avg: number | null;
  ntc_temp_max: number | null;
  ntc_temp_min: number | null;
  wind_dir_avg: number | null;
  wind_dir_max: number | null;
  wind_dir_min: number | null;
  wind_speed_avg: number | null;
  wind_speed_max: number | null;
  wind_speed_min: number | null;
  soil_temp_inst: number | null;
  soil_temp_avg: number | null;
  soil_temp_max: number | null;
  soil_temp_min: number | null;
  soil_moisture_inst: number | null;
  soil_moisture_avg: number | null;
  soil_moisture_max: number | null;
  soil_moisture_min: number | null;
  precipitation: number | null;
}

export interface ParseOptions {
  /** Latitude da estação em graus (padrão: IFES Campus Serra, Serra/ES). */
  latitude: number;
  /** Longitude da estação em graus (padrão: IFES Campus Serra, Serra/ES). */
  longitude: number;
}

export interface ParseResult {
  readings: WeatherReadingInsert[];
  errors: string[];
}

/** Mapa posição 5–60 do TXT -> coluna do banco. */
const FIELD_MAP: Array<[number, keyof WeatherReadingInsert]> = buildFieldMap();

function buildFieldMap(): Array<[number, keyof WeatherReadingInsert]> {
  const map: Array<[number, keyof WeatherReadingInsert]> = [];
  map.push([5, 'internal_temp']);
  const groups: Array<[string, number]> = [
    ['pressure', 4],
    ['air_temp', 4],
    ['humidity', 4],
    ['ghi_pyra', 4],
    ['ghi_net', 4],
    ['reflected', 4],
    ['ir', 4],
    ['spf', 4],
    ['net_rad', 4],
    ['ntc_temp', 4],
  ];
  let pos = 6;
  for (const [name, count] of groups) {
    const suffixes = ['inst', 'avg', 'max', 'min'].slice(0, count);
    for (const suffix of suffixes) {
      map.push([pos++, `${name}_${suffix}` as keyof WeatherReadingInsert]);
    }
  }
  map.push([46, 'wind_dir_avg'], [47, 'wind_dir_max'], [48, 'wind_dir_min']);
  map.push([49, 'wind_speed_avg'], [50, 'wind_speed_max'], [51, 'wind_speed_min']);
  map.push([52, 'soil_temp_inst'], [53, 'soil_temp_avg'], [54, 'soil_temp_max'], [55, 'soil_temp_min']);
  map.push([56, 'soil_moisture_inst'], [57, 'soil_moisture_avg'], [58, 'soil_moisture_max'], [59, 'soil_moisture_min']);
  map.push([60, 'precipitation']);
  return map;
}

const NET_RAD_FIELDS = new Set<string>(['net_rad_inst', 'net_rad_avg', 'net_rad_max', 'net_rad_min']);

/** Elevação solar (graus) pelo algoritmo NOAA simplificado. > 0 = dia. */
export function solarElevation(date: Date, latitude: number, longitude: number): number {
  const rad = Math.PI / 180;
  const dayMs = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const yearStart = Date.UTC(date.getUTCFullYear(), 0, 1);
  const dayOfYear = Math.floor((dayMs - yearStart) / 86400000) + 1;
  const hoursUtc = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const gamma = (2 * Math.PI) / 365 * (dayOfYear - 1 + (hoursUtc - 12) / 24);
  const eqtime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
    - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
  const decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma)
    - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma)
    - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);
  const timeOffset = eqtime + 4 * longitude;
  const tst = hoursUtc * 60 + timeOffset;
  const ha = (tst / 4 - 180) * rad;
  const cosZenith = Math.sin(latitude * rad) * Math.sin(decl) + Math.cos(latitude * rad) * Math.cos(decl) * Math.cos(ha);
  return 90 - Math.acos(Math.min(1, Math.max(-1, cosZenith))) / rad;
}

/** Aplica a regra de sensores: negativo vira NULL (radiação líquida à noite é mantida). */
function sanitize(value: number, column: keyof WeatherReadingInsert, readingAt: Date, options: ParseOptions): number | null {
  if (!Number.isFinite(value)) return null;
  if (value >= 0) return value;
  if (NET_RAD_FIELDS.has(column as string)) {
    return solarElevation(readingAt, options.latitude, options.longitude) > 0 ? null : value;
  }
  return null;
}

export function parseWeatherText(text: string, options: ParseOptions): ParseResult {
  const readings: WeatherReadingInsert[] = [];
  const errors: string[] = [];
  const lines = text.split(/\r?\n/);

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) return;
    const lineNumber = index + 1;

    const fields = line.split(',').map((f) => f.trim());
    if (fields.length < 60) {
      errors.push(`linha ${lineNumber}: esperava 60 campos, veio ${fields.length}`);
      return;
    }

    const [station = '', frequency = '', datePart = '', timePart = ''] = fields;
    // Só a amostragem de 15 em 15 min é guardada; 1h e 24h são ignoradas.
    if (frequency.toLowerCase() !== '15m') {
      errors.push(`ignorada ${lineNumber}: frequência ${frequency} não é 15m`);
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart) || !/^\d{2}:\d{2}:\d{2}$/.test(timePart)) {
      errors.push(`linha ${lineNumber}: data/hora inválida "${datePart} ${timePart}"`);
      return;
    }

    const readingAtMs = Date.parse(`${datePart}T${timePart}Z`);
    if (!Number.isFinite(readingAtMs)) {
      errors.push(`linha ${lineNumber}: data/hora fora do calendário`);
      return;
    }
    const readingAt = new Date(readingAtMs);

    const reading: Partial<WeatherReadingInsert> = {
      station,
      frequency,
      reading_date: datePart,
      reading_time: timePart,
      reading_at: new Date(readingAtMs).toISOString(),
      source_file: null,
    };

    let invalid = false;
    for (const [position, column] of FIELD_MAP) {
      const raw = fields[position - 1];
      const value = raw === '' || raw === undefined ? NaN : Number(raw);
      if (Number.isNaN(value)) {
        (reading as Record<string, unknown>)[column] = null;
        continue;
      }
      const clean = sanitize(value, column, readingAt, options);
      if (clean === null) invalid = true;
      (reading as Record<string, unknown>)[column] = clean;
    }

    readings.push(reading as WeatherReadingInsert);
    if (invalid) {
      errors.push(`linha ${lineNumber} (${datePart} ${timePart}): valores negativos gravados como sem dado`);
    }
  });

  return { readings, errors };
}
