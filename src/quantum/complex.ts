/**
 * Exact complex-number arithmetic for PROJECT QUANTUM's state-vector simulator.
 * Zero UI dependencies; purely functional immutable operations.
 */

export interface Complex {
  readonly re: number;
  readonly im: number;
}

export const C0: Complex = { re: 0, im: 0 };
export const C1: Complex = { re: 1, im: 0 };
export const CI: Complex = { re: 0, im: 1 };
export const CNI: Complex = { re: 0, im: -1 };

export function c(re: number, im = 0): Complex {
  return { re, im };
}

export function cAdd(a: Complex, b: Complex): Complex {
  return { re: a.re + b.re, im: a.im + b.im };
}

export function cSub(a: Complex, b: Complex): Complex {
  return { re: a.re - b.re, im: a.im - b.im };
}

export function cMul(a: Complex, b: Complex): Complex {
  return {
    re: a.re * b.re - a.im * b.im,
    im: a.re * b.im + a.im * b.re,
  };
}

export function cScale(a: Complex, s: number): Complex {
  return { re: a.re * s, im: a.im * s };
}

export function cConj(a: Complex): Complex {
  return { re: a.re, im: -a.im };
}

export function cAbs2(a: Complex): number {
  return a.re * a.re + a.im * a.im;
}

export function cAbs(a: Complex): number {
  return Math.sqrt(cAbs2(a));
}

export function cArg(a: Complex): number {
  return Math.atan2(a.im, a.re);
}

export function cExpI(theta: number): Complex {
  return { re: Math.cos(theta), im: Math.sin(theta) };
}

export function cleanZero(n: number, eps = 1e-10): number {
  return Math.abs(n) < eps ? 0 : n;
}

export function fmtComplex(z: Complex, digits = 3): string {
  const re = cleanZero(z.re);
  const im = cleanZero(z.im);
  if (re === 0 && im === 0) return '0';
  if (im === 0) return re.toFixed(digits).replace(/\.?0+$/, '');
  if (re === 0) {
    if (Math.abs(im - 1) < 1e-6) return 'i';
    if (Math.abs(im + 1) < 1e-6) return '-i';
    return `${im.toFixed(digits).replace(/\.?0+$/, '')}i`;
  }
  const rStr = re.toFixed(digits).replace(/\.?0+$/, '');
  const iAbs = Math.abs(im);
  const iStr = Math.abs(iAbs - 1) < 1e-6 ? 'i' : `${iAbs.toFixed(digits).replace(/\.?0+$/, '')}i`;
  return `${rStr} ${im >= 0 ? '+' : '−'} ${iStr}`;
}

export function fmtRadians(theta: number): string {
  const ratio = theta / Math.PI;
  if (Math.abs(ratio) < 1e-6) return '0';
  if (Math.abs(ratio - 1) < 1e-4) return 'π';
  if (Math.abs(ratio + 1) < 1e-4) return '−π';
  if (Math.abs(ratio - 0.5) < 1e-4) return 'π/2';
  if (Math.abs(ratio + 0.5) < 1e-4) return '−π/2';
  if (Math.abs(ratio - 0.25) < 1e-4) return 'π/4';
  if (Math.abs(ratio + 0.25) < 1e-4) return '−π/4';
  if (Math.abs(ratio - 0.75) < 1e-4) return '3π/4';
  if (Math.abs(ratio - 2) < 1e-4) return '2π';
  return `${theta.toFixed(3)} rad`;
}

/** Deterministic seeded PRNG (Mulberry32) for reproducible Monte Carlo shots */
export function createPrng(seed?: number): () => number {
  if (seed === undefined || Number.isNaN(seed)) {
    return () => Math.random();
  }
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
