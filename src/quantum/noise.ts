import { cAbs2, cScale, createPrng, type Complex } from './complex.ts';
import {
  applyOperation,
  applySingleUnitary,
  formatBasisIndex,
  initBasisState,
  sortOperations,
  stateNorm,
  validateOperation,
  type QuantumCircuit,
} from './engine.ts';
import { getSingleQubitMatrix } from './gates.ts';

/**
 * Educational Monte Carlo quantum trajectory noise engine.
 * Models gate-level Pauli errors (bit-flip, phase-flip, depolarizing),
 * amplitude damping (energy relaxation / T1 decoherence via Kraus operators),
 * and symmetric readout confusion-matrix measurement errors.
 *
 * Scope disclosure: This simplified i.i.d. trajectory model does NOT reproduce
 * correlated crosstalk, non-Markovian 1/f flux noise, or leakage in physical QPUs.
 */

export interface NoiseConfig {
  bitFlipProb: number; // p_X per gate per qubit in [0, 0.35]
  phaseFlipProb: number; // p_Z per gate per qubit in [0, 0.35]
  depolarizingProb: number; // p_dep per gate per qubit in [0, 0.35]
  amplitudeDampingGamma: number; // gamma in [0, 0.5] (energy relaxation |1> -> |0>)
  readoutErrorProb: number; // symmetric bit-flip probability on classical readout [0, 0.3]
}

export const DEFAULT_NOISE_CONFIG: NoiseConfig = {
  bitFlipProb: 0.02,
  phaseFlipProb: 0.02,
  depolarizingProb: 0.03,
  amplitudeDampingGamma: 0.04,
  readoutErrorProb: 0.02,
};

export interface NoisySimulationResult {
  shots: number;
  counts: Record<string, number>;
  frequencies: Record<string, number>;
  noisyProbabilities: number[]; // length 2^n
  totalVariationDistance: number; // 0 = identical, 1 = disjoint
  classicalFidelity: number; // Bhattacharyya coefficient sum sqrt(p_i * q_i)
  meanFinalNorm: number;
  appliedErrorsCount: number;
}

/** Apply single-qubit amplitude damping Kraus channel via quantum trajectory jump */
function applyAmplitudeDampingStep(
  state: Complex[],
  numQubits: number,
  target: number,
  gamma: number,
  rng: () => number,
): { state: Complex[]; jumped: boolean } {
  if (gamma <= 1e-9) return { state, jumped: false };
  const dim = 1 << numQubits;
  const bitMask = 1 << (numQubits - 1 - target);
  // Compute probability p1 of Jump operator K1 = [[0, sqrt(gamma)], [0, 0]]
  let pop1 = 0;
  for (let i = 0; i < dim; i++) {
    if ((i & bitMask) !== 0) pop1 += cAbs2(state[i]);
  }
  const pJump = gamma * pop1;

  if (rng() < pJump && pJump > 1e-12) {
    // Jump: |1> -> |0> and normalize
    const next: Complex[] = Array.from({ length: dim }, () => ({ re: 0, im: 0 }));
    const inv = 1 / Math.sqrt(Math.max(1e-12, pJump));
    const sg = Math.sqrt(gamma);
    for (let i = 0; i < dim; i++) {
      if ((i & bitMask) !== 0) {
        const dest = i & ~bitMask;
        next[dest] = cScale(state[i], sg * inv);
      }
    }
    return { state: next, jumped: true };
  }

  // No-jump Kraus operator K0 = diag(1, sqrt(1 - gamma)) and renormalize
  const keep = Math.sqrt(Math.max(0, 1 - gamma));
  const next: Complex[] = state.map((amp, i) =>
    (i & bitMask) !== 0 ? cScale(amp, keep) : { re: amp.re, im: amp.im },
  );
  const norm = stateNorm(next) || 1;
  return {
    state: next.map((amp) => cScale(amp, 1 / norm)),
    jumped: false,
  };
}

/** Run Monte Carlo quantum trajectory noisy simulation against a circuit */
export function simulateNoisyCircuit(
  circuit: QuantumCircuit,
  idealProbabilities: number[],
  noise: NoiseConfig,
  shots: number,
  seed?: number,
): NoisySimulationResult {
  const rng = createPrng(seed);
  const numQubits = circuit.numQubits;
  const dim = 1 << numQubits;
  const sortedOps = sortOperations(circuit.operations);

  const counts: Record<string, number> = {};
  const X_MAT = getSingleQubitMatrix('X');
  const Y_MAT = getSingleQubitMatrix('Y');
  const Z_MAT = getSingleQubitMatrix('Z');

  let appliedErrorsCount = 0;
  let normSum = 0;

  for (let s = 0; s < shots; s++) {
    let state = initBasisState(numQubits, circuit.initialBits);

    for (const op of sortedOps) {
      if (validateOperation(op, numQubits) !== null) continue;
      state = applyOperation(state, numQubits, op);

      const touched = [...(op.controls ?? []), ...op.targets];
      for (const q of touched) {
        if (noise.bitFlipProb > 0 && rng() < noise.bitFlipProb) {
          state = applySingleUnitary(state, numQubits, q, X_MAT);
          appliedErrorsCount++;
        }
        if (noise.phaseFlipProb > 0 && rng() < noise.phaseFlipProb) {
          state = applySingleUnitary(state, numQubits, q, Z_MAT);
          appliedErrorsCount++;
        }
        if (noise.depolarizingProb > 0 && rng() < noise.depolarizingProb) {
          const branch = rng();
          if (branch < 1 / 3) state = applySingleUnitary(state, numQubits, q, X_MAT);
          else if (branch < 2 / 3) state = applySingleUnitary(state, numQubits, q, Y_MAT);
          else state = applySingleUnitary(state, numQubits, q, Z_MAT);
          appliedErrorsCount++;
        }
        if (noise.amplitudeDampingGamma > 0) {
          const res = applyAmplitudeDampingStep(state, numQubits, q, noise.amplitudeDampingGamma, rng);
          state = res.state;
          if (res.jumped) appliedErrorsCount++;
        }
      }
    }

    normSum += stateNorm(state);

    // Sample outcome from trajectory state
    const r = rng();
    let acc = 0;
    let outcomeIdx = dim - 1;
    for (let i = 0; i < dim; i++) {
      acc += cAbs2(state[i]);
      if (r <= acc) {
        outcomeIdx = i;
        break;
      }
    }

    // Apply classical readout confusion error independently per bit
    let bits = formatBasisIndex(outcomeIdx, numQubits).split('');
    if (noise.readoutErrorProb > 0) {
      bits = bits.map((b) => {
        if (rng() < noise.readoutErrorProb) {
          appliedErrorsCount++;
          return b === '0' ? '1' : '0';
        }
        return b;
      });
    }
    const key = bits.join('');
    counts[key] = (counts[key] ?? 0) + 1;
  }

  const noisyProbabilities: number[] = Array.from({ length: dim }, (_, i) => {
    const k = formatBasisIndex(i, numQubits);
    return (counts[k] ?? 0) / Math.max(1, shots);
  });

  const frequencies: Record<string, number> = {};
  for (const [k, c] of Object.entries(counts)) {
    frequencies[k] = c / Math.max(1, shots);
  }

  // Statistical comparison: TVD = 0.5 * sum |p_i - q_i|, Bhattacharyya = sum sqrt(p_i * q_i)
  let tvdSum = 0;
  let bhattSum = 0;
  for (let i = 0; i < dim; i++) {
    const p = idealProbabilities[i] ?? 0;
    const q = noisyProbabilities[i] ?? 0;
    tvdSum += Math.abs(p - q);
    bhattSum += Math.sqrt(Math.max(0, p * q));
  }

  return {
    shots,
    counts,
    frequencies,
    noisyProbabilities,
    totalVariationDistance: Math.min(1, 0.5 * tvdSum),
    classicalFidelity: Math.min(1, bhattSum),
    meanFinalNorm: normSum / Math.max(1, shots),
    appliedErrorsCount,
  };
}
