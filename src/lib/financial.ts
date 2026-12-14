/** Tarifa de referência: EDP ES, Grupo A4 Verde, posto Fora de Ponta (geração solar ocorre fora da ponta), sem ICMS. */
export const A4_TARIFF = 0.9;
export const revenue = (kwh: number, tariff = A4_TARIFF) => (Number.isFinite(kwh) ? kwh * tariff : 0);
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmtBRL = (v: number) => brl.format(v);
