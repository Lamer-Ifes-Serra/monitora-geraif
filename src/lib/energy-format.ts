/** Escala energia em kWh para kWh/MWh/GWh, com até 2 casas decimais (pt-BR). */
export function energyParts(kwh: number | null | undefined): { value: string; unit: string } {
  if (kwh == null || !Number.isFinite(kwh)) return { value: '—', unit: 'kWh' };
  const a = Math.abs(kwh);
  const [v, unit] = a >= 1e6 ? [kwh / 1e6, 'GWh'] : a >= 1000 ? [kwh / 1000, 'MWh'] : [kwh, 'kWh'];
  return { value: v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), unit };
}
export const fmtEnergy = (kwh: number | null | undefined) => { const p = energyParts(kwh); return `${p.value} ${p.unit}`; };
