import { cAbs2, cAdd, cConj, cMul, createPrng, type Complex } from './complex.ts';
import { GATE_META, getSingleQubitMatrix, type GateType, type SingleGateType } from './gates.ts';

/**
 * Core state-vector quantum simulator.
 * Bit convention (big-endian): qubit 0 is the MOST significant bit of the basis index.
 * Example (n=2): index 0 = |00⟩, 1 = |01⟩, 2 = |10⟩, 3 = |11⟩ (|q0 q1⟩).
 */

export const MAX_QUBITS = 6; // 2^6 = 64 complex amplitudes — instant in browser and mobile

export interface CircuitOperation {
  id: string;
  gate: GateType;
  column: number;
  targets: number[]; // single-qubit: [t]; CNOT/CZ: [target]; SWAP: [a, b]; TOFFOLI: [target]
  controls?: number[]; // CNOT/CZ: [c]; TOFFOLI: [c1, c2]
  angle?: number; // radians for RX, RY, RZ
  note?: string;
}

export interface QuantumCircuit {
  id: string;
  name: string;
  description: string;
  numQubits: number;
  initialBits: number[]; // 0 or 1 per qubit
  operations: CircuitOperation[];
  updatedAt: number;
}

export interface QubitBlochState {
  qubit: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  purity: number; // Tr(rho^2) = (1 + r^2) / 2 in [0.5, 1.0]
  entropyBits: number; // Von Neumann entropy S(rho) in [0, 1]
  prob0: number;
  prob1: number;
  theta: number; // polar angle [0, pi]
  phi: number; // azimuthal angle [-pi, pi]
}

export interface BasisEntry {
  index: number;
  bits: string;
  amp: Complex;
  probability: number;
  phaseRad: number;
}

export interface SimulationStepSnapshot {
  stepIndex: number; // 0 = initial state, k = after k-th sorted op
  operation: CircuitOperation | null;
  state: Complex[];
  probabilities: number[];
  bloch: QubitBlochState[];
  norm: number;
}

export interface SimulationResult {
  numQubits: number;
  sortedOps: CircuitOperation[];
  snapshots: SimulationStepSnapshot[];
  finalState: Complex[];
  probabilities: number[];
  bloch: QubitBlochState[];
  concurrence2Q: number | null; // exact Wootters concurrence when numQubits === 2
  norm: number;
  validationErrors: string[];
}

export interface ShotResult {
  shots: number;
  counts: Record<string, number>;
  frequencies: Record<string, number>;
  mostLikely: string;
  seed?: number;
}

/** Validate a single circuit operation against register bounds and duplicate qubits */
export function validateOperation(op: CircuitOperation, numQubits: number): string | null {
  const meta = GATE_META[op.gate];
  const all = [...(op.controls ?? []), ...op.targets];
  if (all.length !== meta.qubitsRequired) {
    return `${op.gate} requires ${meta.qubitsRequired} distinct qubit(s), got ${all.length}.`;
  }
  const seen = new Set<number>();
  for (const q of all) {
    if (!Number.isInteger(q) || q < 0 || q >= numQubits) {
      return `${op.gate} references out-of-range qubit q${q} (register has ${numQubits}).`;
    }
    if (seen.has(q)) {
      return `${op.gate} cannot act on the same qubit (q${q}) more than once.`;
    }
    seen.add(q);
  }
  return null;
}

export function validateCircuit(circuit: QuantumCircuit): string[] {
  const errors: string[] = [];
  if (circuit.numQubits < 1 || circuit.numQubits > MAX_QUBITS) {
    errors.push(`Qubit count must be between 1 and ${MAX_QUBITS}.`);
  }
  for (const op of circuit.operations) {
    const err = validateOperation(op, circuit.numQubits);
    if (err) errors.push(err);
  }
  return errors;
}

/** Return operations ordered canonically by column, then lowest target qubit */
export function sortOperations(ops: CircuitOperation[]): CircuitOperation[] {
  return [...ops].sort((a, b) => {
    if (a.column !== b.column) return a.column - b.column;
    const aq = Math.min(...a.targets, ...(a.controls ?? []));
    const bq = Math.min(...b.targets, ...(b.controls ?? []));
    return aq - bq;
  });
}

export function initBasisState(numQubits: number, initialBits?: number[]): Complex[] {
  const dim = 1 << numQubits;
  const state: Complex[] = Array.from({ length: dim }, () => ({ re: 0, im: 0 }));
  let idx = 0;
  for (let q = 0; q < numQubits; q++) {
    const bit = initialBits?.[q] ? 1 : 0;
    idx |= bit << (numQubits - 1 - q);
  }
  state[idx] = { re: 1, im: 0 };
  return state;
}

export function cloneState(state: Complex[]): Complex[] {
  return state.map((z) => ({ re: z.re, im: z.im }));
}

export function stateNorm(state: Complex[]): number {
  let sum = 0;
  for (let i = 0; i < state.length; i++) {
    sum += cAbs2(state[i]);
  }
  return Math.sqrt(sum);
}

/** Apply an arbitrary 2×2 unitary matrix U on qubit `target` using bit-stride pairing */
export function applySingleUnitary(
  state: Complex[],
  numQubits: number,
  target: number,
  u: [[Complex, Complex], [Complex, Complex]],
): Complex[] {
  const next = cloneState(state);
  const dim = 1 << numQubits;
  const bitMask = 1 << (numQubits - 1 - target);
  for (let i = 0; i < dim; i++) {
    if ((i & bitMask) !== 0) continue;
    const j = i | bitMask;
    const a0 = state[i];
    const a1 = state[j];
    next[i] = cAdd(cMul(u[0][0], a0), cMul(u[0][1], a1));
    next[j] = cAdd(cMul(u[1][0], a0), cMul(u[1][1], a1));
  }
  return next;
}

/** Apply a controlled-X (CNOT/Toffoli) with arbitrary number of control qubits */
export function applyControlledX(
  state: Complex[],
  numQubits: number,
  controls: number[],
  target: number,
): Complex[] {
  const next = cloneState(state);
  const dim = 1 << numQubits;
  const targetMask = 1 << (numQubits - 1 - target);
  let controlMask = 0;
  for (const c of controls) {
    controlMask |= 1 << (numQubits - 1 - c);
  }
  for (let i = 0; i < dim; i++) {
    if ((i & targetMask) !== 0) continue;
    if ((i & controlMask) !== controlMask) continue;
    const j = i | targetMask;
    next[i] = state[j];
    next[j] = state[i];
  }
  return next;
}

/** Apply Controlled-Z */
export function applyCZ(state: Complex[], numQubits: number, control: number, target: number): Complex[] {
  const next = cloneState(state);
  const mask = (1 << (numQubits - 1 - control)) | (1 << (numQubits - 1 - target));
  for (let i = 0; i < state.length; i++) {
    if ((i & mask) === mask) {
      next[i] = { re: -state[i].re, im: -state[i].im };
    }
  }
  return next;
}

/** Apply SWAP between qubits a and b */
export function applySWAP(state: Complex[], numQubits: number, a: number, b: number): Complex[] {
  const next = cloneState(state);
  const maskA = 1 << (numQubits - 1 - a);
  const maskB = 1 << (numQubits - 1 - b);
  for (let i = 0; i < state.length; i++) {
    const bitA = (i & maskA) !== 0 ? 1 : 0;
    const bitB = (i & maskB) !== 0 ? 1 : 0;
    if (bitA === 0 && bitB === 1) {
      const j = (i | maskA) & ~maskB;
      next[i] = state[j];
      next[j] = state[i];
    }
  }
  return next;
}

export function applyOperation(
  state: Complex[],
  numQubits: number,
  op: CircuitOperation,
): Complex[] {
  switch (op.gate) {
    case 'I':
    case 'X':
    case 'Y':
    case 'Z':
    case 'H':
    case 'S':
    case 'T':
    case 'RX':
    case 'RY':
    case 'RZ': {
      const u = getSingleQubitMatrix(
        op.gate as SingleGateType,
        op.angle ?? GATE_META[op.gate].defaultAngle ?? Math.PI / 2,
      );
      return applySingleUnitary(state, numQubits, op.targets[0], u);
    }
    case 'CNOT':
      return applyControlledX(state, numQubits, op.controls ?? [], op.targets[0]);
    case 'TOFFOLI':
      return applyControlledX(state, numQubits, op.controls ?? [], op.targets[0]);
    case 'CZ':
      return applyCZ(state, numQubits, op.controls![0], op.targets[0]);
    case 'SWAP':
      return applySWAP(state, numQubits, op.targets[0], op.targets[1]);
  }
}

export function getProbabilities(state: Complex[]): number[] {
  return state.map((z) => cAbs2(z));
}

export function formatBasisIndex(index: number, numQubits: number): string {
  return index.toString(2).padStart(numQubits, '0');
}

export function getBasisEntries(state: Complex[], numQubits: number): BasisEntry[] {
  return state.map((amp, index) => ({
    index,
    bits: formatBasisIndex(index, numQubits),
    amp,
    probability: cAbs2(amp),
    phaseRad: Math.atan2(amp.im, amp.re),
  }));
}

/**
 * Exact reduced density matrix ρ_q via partial trace over all qubits ≠ q.
 * Gives exact Bloch vector (x, y, z), purity Tr(ρ²), and Von Neumann entropy S(ρ).
 */
export function computeBlochVectors(state: Complex[], numQubits: number): QubitBlochState[] {
  const dim = 1 << numQubits;
  const result: QubitBlochState[] = [];

  for (let q = 0; q < numQubits; q++) {
    const bitMask = 1 << (numQubits - 1 - q);
    let rho00 = 0;
    let rho11 = 0;
    let rho01Re = 0;
    let rho01Im = 0;

    for (let i = 0; i < dim; i++) {
      if ((i & bitMask) !== 0) continue;
      const j = i | bitMask;
      const a0 = state[i];
      const a1 = state[j];
      rho00 += cAbs2(a0);
      rho11 += cAbs2(a1);
      // rho_01 = sum a0 * conj(a1)
      const prod = cMul(a0, cConj(a1));
      rho01Re += prod.re;
      rho01Im += prod.im;
    }

    // For density matrix [[rho00, rho01], [rho10, rho11]]:
    // x = 2 Re(rho01), y = -2 Im(rho01) = 2 Im(rho10), z = rho00 - rho11
    const x = 2 * rho01Re;
    const y = -2 * rho01Im;
    const z = rho00 - rho11;
    const radius = Math.min(1, Math.sqrt(x * x + y * y + z * z));
    const purity = Math.min(1, Math.max(0.5, 0.5 * (1 + radius * radius)));

    // Eigenvalues of 2x2 Hermitian rho are (1 ± r)/2
    const lPlus = Math.max(0, Math.min(1, 0.5 * (1 + radius)));
    const lMinus = Math.max(0, Math.min(1, 0.5 * (1 - radius)));
    const hTerm = (p: number) => (p > 1e-12 ? -p * Math.log2(p) : 0);
    const entropyBits = Math.max(0, Math.min(1, hTerm(lPlus) + hTerm(lMinus)));

    const theta = Math.acos(Math.max(-1, Math.min(1, z / (radius > 1e-9 ? radius : 1))));
    const phi = Math.atan2(y, x);

    result.push({
      qubit: q,
      x: Math.abs(x) < 1e-10 ? 0 : x,
      y: Math.abs(y) < 1e-10 ? 0 : y,
      z: Math.abs(z) < 1e-10 ? 0 : z,
      radius: Math.abs(radius) < 1e-10 ? 0 : radius,
      purity,
      entropyBits: Math.abs(entropyBits) < 1e-10 ? 0 : entropyBits,
      prob0: rho00,
      prob1: rho11,
      theta: radius < 1e-9 ? 0 : theta,
      phi: Math.abs(x) < 1e-9 && Math.abs(y) < 1e-9 ? 0 : phi,
    });
  }

  return result;
}

/** Exact Wootters concurrence for pure 2-qubit states: C = 2|a00*a11 - a01*a10| */
export function computeTwoQubitConcurrence(state: Complex[], numQubits: number): number | null {
  if (numQubits !== 2 || state.length !== 4) return null;
  const detRe =
    state[0].re * state[3].re - state[0].im * state[3].im -
    (state[1].re * state[2].re - state[1].im * state[2].im);
  const detIm =
    state[0].re * state[3].im + state[0].im * state[3].re -
    (state[1].re * state[2].im + state[1].im * state[2].re);
  return Math.max(0, Math.min(1, 2 * Math.sqrt(detRe * detRe + detIm * detIm)));
}

/** Full step-by-step ideal state-vector simulation */
export function simulateCircuit(circuit: QuantumCircuit): SimulationResult {
  const validationErrors = validateCircuit(circuit);
  const numQubits = Math.max(1, Math.min(MAX_QUBITS, circuit.numQubits));
  const sortedOps = sortOperations(circuit.operations);

  let state = initBasisState(numQubits, circuit.initialBits);
  const snapshots: SimulationStepSnapshot[] = [
    {
      stepIndex: 0,
      operation: null,
      state: cloneState(state),
      probabilities: getProbabilities(state),
      bloch: computeBlochVectors(state, numQubits),
      norm: stateNorm(state),
    },
  ];

  for (let idx = 0; idx < sortedOps.length; idx++) {
    const op = sortedOps[idx];
    if (validateOperation(op, numQubits) !== null) continue;
    state = applyOperation(state, numQubits, op);
    snapshots.push({
      stepIndex: idx + 1,
      operation: op,
      state: cloneState(state),
      probabilities: getProbabilities(state),
      bloch: computeBlochVectors(state, numQubits),
      norm: stateNorm(state),
    });
  }

  return {
    numQubits,
    sortedOps,
    snapshots,
    finalState: state,
    probabilities: getProbabilities(state),
    bloch: computeBlochVectors(state, numQubits),
    concurrence2Q: computeTwoQubitConcurrence(state, numQubits),
    norm: stateNorm(state),
    validationErrors,
  };
}

/** Genuine finite-shot Monte Carlo measurement sampling from calculated probabilities */
export function sampleMeasurements(
  probabilities: number[],
  numQubits: number,
  shots: number,
  seed?: number,
): ShotResult {
  const rng = createPrng(seed);
  const totalP = probabilities.reduce((acc, p) => acc + p, 0) || 1;
  const cdf: number[] = [];
  let running = 0;
  for (let i = 0; i < probabilities.length; i++) {
    running += probabilities[i] / totalP;
    cdf.push(running);
  }

  const counts: Record<string, number> = {};
  for (let s = 0; s < shots; s++) {
    const r = rng();
    let pick = cdf.length - 1;
    for (let i = 0; i < cdf.length; i++) {
      if (r <= cdf[i]) {
        pick = i;
        break;
      }
    }
    const key = formatBasisIndex(pick, numQubits);
    counts[key] = (counts[key] ?? 0) + 1;
  }

  const frequencies: Record<string, number> = {};
  let mostLikely = formatBasisIndex(0, numQubits);
  let bestCount = -1;
  for (const [key, count] of Object.entries(counts)) {
    frequencies[key] = count / Math.max(1, shots);
    if (count > bestCount) {
      bestCount = count;
      mostLikely = key;
    }
  }

  return { shots, counts, frequencies, mostLikely, seed };
}

/** Compute quantum state fidelity F = |⟨ψ|φ⟩|² between two pure state vectors */
export function stateFidelity(a: Complex[], b: Complex[]): number {
  let re = 0;
  let im = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const p = cMul(cConj(a[i]), b[i]);
    re += p.re;
    im += p.im;
  }
  return Math.max(0, Math.min(1, re * re + im * im));
}

export function buildBlochState(theta: number, phi: number): Complex[] {
  return [
    { re: Math.cos(theta / 2), im: 0 },
    { re: Math.sin(theta / 2) * Math.cos(phi), im: Math.sin(theta / 2) * Math.sin(phi) },
  ];
}
