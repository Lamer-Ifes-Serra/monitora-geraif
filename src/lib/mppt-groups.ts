/** Cada MPPT recebe três strings consecutivas: MPPT1 → PV1–PV3, MPPT2 → PV4–PV6, etc. */
export const mpptStrings = (mppt: number) => [1, 2, 3].map(k => (mppt - 1) * 3 + k);
