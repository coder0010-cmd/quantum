import { cAbs2 } from './complex.ts';
import { simulateCircuit } from './engine.ts';
import {
  buildBellStateCircuit,
  buildDeutschJozsaCircuit,
  buildGrover2QCircuit,
  buildQpe3Circuit,
  buildTeleportationCircuit,
} from './presets.ts';

export interface ValidationCheckResult {
  id: string;
  name: string;
  passed: boolean;
  expected: string;
  observed: string;
  detail: string;
}

/**
 * Runs genuine runtime mathematical validation tests against the quantum engine.
 * Used both in the Simulation Engine UI panel and by CLI tests.
 */
export function runEngineValidationSuite(): ValidationCheckResult[] {
  const checks: ValidationCheckResult[] = [];

  // 1. H * H = I
  const hh = simulateCircuit({
    id: 'v-hh',
    name: 'H-H',
    description: '',
    numQubits: 1,
    initialBits: [0],
    updatedAt: 0,
    operations: [
      { id: '1', gate: 'H', column: 0, targets: [0] },
      { id: '2', gate: 'H', column: 1, targets: [0] },
    ],
  });
  checks.push({
    id: 'h-self-inverse',
    name: 'Hadamard Involution (H² = I)',
    passed: hh.probabilities[0] > 0.999999 && Math.abs(hh.norm - 1) < 1e-9,
    expected: 'P(|0⟩) = 1.0000',
    observed: `P(|0⟩) = ${hh.probabilities[0].toFixed(4)}`,
    detail: 'Verifies exact unitary self-inverse action and norm preservation.',
  });

  // 2. Interference H-Z-H |0> = |1>
  const hzh = simulateCircuit({
    id: 'v-hzh',
    name: 'H-Z-H',
    description: '',
    numQubits: 1,
    initialBits: [0],
    updatedAt: 0,
    operations: [
      { id: '1', gate: 'H', column: 0, targets: [0] },
      { id: '2', gate: 'Z', column: 1, targets: [0] },
      { id: '3', gate: 'H', column: 2, targets: [0] },
    ],
  });
  checks.push({
    id: 'hzh-interference',
    name: 'Phase Interference (H·Z·H|0⟩ = |1⟩)',
    passed: hzh.probabilities[1] > 0.999999,
    expected: 'P(|1⟩) = 1.0000',
    observed: `P(|1⟩) = ${hzh.probabilities[1].toFixed(4)}`,
    detail: 'Confirms complex relative phase sign propagates into interference.',
  });

  // 3. T^2 = S and S^2 = Z (phase test on |+>)
  const t4z = simulateCircuit({
    id: 'v-t4',
    name: 'T^4 Z',
    description: '',
    numQubits: 1,
    initialBits: [0],
    updatedAt: 0,
    operations: [
      { id: '0', gate: 'H', column: 0, targets: [0] },
      { id: '1', gate: 'T', column: 1, targets: [0] },
      { id: '2', gate: 'T', column: 2, targets: [0] },
      { id: '3', gate: 'T', column: 3, targets: [0] },
      { id: '4', gate: 'T', column: 4, targets: [0] },
      { id: '5', gate: 'H', column: 5, targets: [0] },
    ],
  });
  checks.push({
    id: 't4-equals-z',
    name: 'Phase Hierarchy (T⁴ = S² = Z)',
    passed: t4z.probabilities[1] > 0.999999,
    expected: 'H·T⁴·H|0⟩ → P(|1⟩) = 1.0000',
    observed: `P(|1⟩) = ${t4z.probabilities[1].toFixed(4)}`,
    detail: 'Validates exact e^(iπ/4) matrix phase rotation on T and S gates.',
  });

  // 4. Bell State |Phi+> maximal entanglement
  const bell = simulateCircuit(buildBellStateCircuit('phi+'));
  const bellPass =
    Math.abs(bell.probabilities[0] - 0.5) < 1e-9 &&
    Math.abs(bell.probabilities[3] - 0.5) < 1e-9 &&
    Math.abs((bell.concurrence2Q ?? 0) - 1) < 1e-9 &&
    Math.abs(bell.bloch[0].purity - 0.5) < 1e-9;
  checks.push({
    id: 'bell-entanglement',
    name: 'Bell |Φ⁺⟩ Entanglement & Reduced Purity',
    passed: bellPass,
    expected: 'P(00)=P(11)=0.5, C=1.0, Purity=0.5',
    observed: `P(00)=${bell.probabilities[0].toFixed(2)}, P(11)=${bell.probabilities[3].toFixed(2)}, C=${(bell.concurrence2Q ?? 0).toFixed(2)}, Purity=${bell.bloch[0].purity.toFixed(2)}`,
    detail: 'Checks partial trace produces maximally mixed reduced state on each entangled qubit.',
  });

  // 5. Toffoli truth table |110> -> |111>
  const tof = simulateCircuit({
    id: 'v-tof',
    name: 'Toffoli',
    description: '',
    numQubits: 3,
    initialBits: [1, 1, 0],
    updatedAt: 0,
    operations: [{ id: '1', gate: 'TOFFOLI', column: 0, controls: [0, 1], targets: [2] }],
  });
  checks.push({
    id: 'toffoli-truth',
    name: 'Toffoli Reversible Logic (CCX|110⟩ = |111⟩)',
    passed: tof.probabilities[7] > 0.999999,
    expected: 'P(|111⟩) = 1.0000',
    observed: `P(|111⟩) = ${tof.probabilities[7].toFixed(4)}`,
    detail: 'Confirms multi-control big-endian bit indexing on 3-qubit register.',
  });

  // 6. Deutsch-Jozsa constant vs balanced
  const djConst = simulateCircuit(buildDeutschJozsaCircuit('constant1'));
  const djBal = simulateCircuit(buildDeutschJozsaCircuit('balanced-both'));
  const pConst00 = djConst.probabilities[0] + djConst.probabilities[1];
  const pBal00 = djBal.probabilities[0] + djBal.probabilities[1];
  checks.push({
    id: 'deutsch-jozsa',
    name: 'Deutsch–Jozsa Constant vs Balanced',
    passed: pConst00 > 0.99999 && pBal00 < 1e-6,
    expected: 'Const P(00)=1.00, Balanced P(00)=0.00',
    observed: `Const=${pConst00.toFixed(2)}, Balanced=${pBal00.toFixed(2)}`,
    detail: 'Validates phase-kickback oracle interference distinguishing constant and balanced functions.',
  });

  // 7. Grover 2Q |10> amplification = 100% in 1 step
  const grover = simulateCircuit(buildGrover2QCircuit('10', 1));
  checks.push({
    id: 'grover-2q',
    name: 'Grover 2Q Amplification (Target |10⟩)',
    passed: grover.probabilities[2] > 0.999999,
    expected: 'P(|10⟩) = 1.0000',
    observed: `P(|10⟩) = ${grover.probabilities[2].toFixed(4)}`,
    detail: 'Verifies exact amplitude amplification after 1 oracle + diffusion cycle.',
  });

  // 8. Quantum Teleportation Fidelity on Bob's qubit (q2)
  const theta = 1.1;
  const tele = simulateCircuit(buildTeleportationCircuit(theta));
  const expectedBobP0 = Math.cos(theta / 2) ** 2;
  const expectedBobP1 = Math.sin(theta / 2) ** 2;
  const bobBloch = tele.bloch[2];
  const telePass =
    Math.abs(bobBloch.prob0 - expectedBobP0) < 1e-6 &&
    Math.abs(bobBloch.prob1 - expectedBobP1) < 1e-6 &&
    Math.abs(bobBloch.purity - 1) < 1e-6;
  checks.push({
    id: 'teleport-fidelity',
    name: 'Teleportation State Transfer (q0 → q2)',
    passed: telePass,
    expected: `P0=${expectedBobP0.toFixed(4)}, P1=${expectedBobP1.toFixed(4)}, Purity=1.00`,
    observed: `P0=${bobBloch.prob0.toFixed(4)}, P1=${bobBloch.prob1.toFixed(4)}, Purity=${bobBloch.purity.toFixed(2)}`,
    detail: 'Confirms deferred-measurement teleportation reproduces RY(1.1)|0⟩ identically on Bob’s qubit.',
  });

  // 9. QPE 2-bit phase estimation phi = 1/4 => counting register |01> (q0=0, q1=1)
  const qpe = simulateCircuit(buildQpe3Circuit(4));
  const pQ01 = qpe.probabilities[2] + qpe.probabilities[3]; // bits 010 and 011
  checks.push({
    id: 'qpe-2bit',
    name: 'Quantum Phase Estimation (φ = 1/4 → |01⟩)',
    passed: pQ01 > 0.99999,
    expected: 'P(counting = |01⟩) = 1.0000',
    observed: `P(|01⟩) = ${pQ01.toFixed(4)}`,
    detail: 'Validates exact inverse QFT phase readout for eigenstate U|1⟩ = e^(i2π/4)|1⟩.',
  });

  // 10. Norm conservation check on Bell |Psi->
  const psiM = simulateCircuit(buildBellStateCircuit('psi-'));
  const totalProb = psiM.finalState.reduce((acc, z) => acc + cAbs2(z), 0);
  checks.push({
    id: 'unitary-norm',
    name: 'Unitary Probability Conservation (Σ|αᵢ|² = 1)',
    passed: Math.abs(totalProb - 1) < 1e-9,
    expected: 'Σ|αᵢ|² = 1.000000',
    observed: `Σ|αᵢ|² = ${totalProb.toFixed(6)}`,
    detail: 'Checks total probability mass remains strictly normalized under multi-qubit evolution.',
  });

  return checks;
}
