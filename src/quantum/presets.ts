import type { CircuitOperation, QuantumCircuit } from './engine.ts';

let opSeq = 1;
export function nextOpId(prefix = 'op'): string {
  return `${prefix}-${Date.now().toString(36)}-${opSeq++}`;
}

function op(
  gate: CircuitOperation['gate'],
  column: number,
  targets: number[],
  controls?: number[],
  angle?: number,
  note?: string,
): CircuitOperation {
  return {
    id: `${gate.toLowerCase()}-c${column}-q${targets.join('_')}`,
    gate,
    column,
    targets,
    controls,
    angle,
    note,
  };
}

export interface ExperimentPreset {
  id: string;
  code: string;
  name: string;
  category: 'fundamentals' | 'entanglement' | 'interference' | 'algorithm';
  tagline: string;
  explanation: string;
  circuit: QuantumCircuit;
}

export const EXPERIMENT_PRESETS: ExperimentPreset[] = [
  {
    id: 'superposition',
    code: 'EXP-01',
    name: 'Single-Qubit Superposition',
    category: 'fundamentals',
    tagline: 'H|0⟩ = (|0⟩ + |1⟩)/√2',
    explanation:
      'Applies a Hadamard gate to |0⟩, placing the qubit on the Bloch equator at |+⟩ with exact 50% / 50% measurement probabilities.',
    circuit: {
      id: 'preset-superposition',
      name: 'Single-Qubit Superposition',
      description: 'Creates an equal superposition |+⟩ using a Hadamard gate.',
      numQubits: 1,
      initialBits: [0],
      updatedAt: 0,
      operations: [op('H', 0, [0], undefined, undefined, 'Creates equal superposition |+⟩')],
    },
  },
  {
    id: 'pauli-x',
    code: 'EXP-02',
    name: 'Pauli-X Transformation',
    category: 'fundamentals',
    tagline: 'X|0⟩ = |1⟩',
    explanation:
      'Quantum NOT operation rotating the state vector by π radians about the X-axis to flip |0⟩ cleanly into |1⟩.',
    circuit: {
      id: 'preset-pauli-x',
      name: 'Pauli-X Transformation',
      description: 'Demonstrates deterministic bit flip X|0⟩ = |1⟩.',
      numQubits: 1,
      initialBits: [0],
      updatedAt: 0,
      operations: [op('X', 0, [0], undefined, undefined, 'Bit flip from |0⟩ to |1⟩')],
    },
  },
  {
    id: 'bell-state',
    code: 'EXP-03',
    name: 'Bell State Generation (|Φ⁺⟩)',
    category: 'entanglement',
    tagline: 'CNOT(H⊗I)|00⟩ = (|00⟩ + |11⟩)/√2',
    explanation:
      'Generates the maximally entangled |Φ⁺⟩ Bell pair. Each qubit individually sits at the Bloch center (purity 0.5, entropy 1.0 bit), yet measurements are 100% correlated.',
    circuit: {
      id: 'preset-bell-phi-plus',
      name: 'Bell State |Φ⁺⟩',
      description: 'Hadamard on q0 followed by CNOT(q0 → q1).',
      numQubits: 2,
      initialBits: [0, 0],
      updatedAt: 0,
      operations: [
        op('H', 0, [0], undefined, undefined, 'Superpose control qubit q0'),
        op('CNOT', 1, [1], [0], undefined, 'Entangle q1 with q0'),
      ],
    },
  },
  {
    id: 'ghz-entanglement',
    code: 'EXP-04',
    name: 'Quantum Entanglement (3-Qubit GHZ)',
    category: 'entanglement',
    tagline: '(|000⟩ + |111⟩)/√2',
    explanation:
      'Greenberger–Horne–Zeilinger (GHZ) state extending Bell entanglement across three qubits: only |000⟩ and |111⟩ occur with 50% probability each.',
    circuit: {
      id: 'preset-ghz-3',
      name: '3-Qubit GHZ State',
      description: 'Maximally entangled 3-qubit state (|000⟩ + |111⟩)/√2.',
      numQubits: 3,
      initialBits: [0, 0, 0],
      updatedAt: 0,
      operations: [
        op('H', 0, [0], undefined, undefined, 'Superpose q0'),
        op('CNOT', 1, [1], [0], undefined, 'Spread entanglement to q1'),
        op('CNOT', 2, [2], [1], undefined, 'Spread entanglement to q2'),
      ],
    },
  },
  {
    id: 'interference',
    code: 'EXP-05',
    name: 'Quantum Interference (H–Z–H)',
    category: 'interference',
    tagline: 'H·Z·H|0⟩ = |1⟩',
    explanation:
      'Demonstrates phase kick / destructive interference: H creates |+⟩, Z flips the phase of |1⟩ to yield |−⟩, and the second H constructively amplifies |1⟩ to 100%.',
    circuit: {
      id: 'preset-interference',
      name: 'Quantum Interference (H–Z–H)',
      description: 'Converts a hidden relative phase flip into a deterministic bit flip.',
      numQubits: 1,
      initialBits: [0],
      updatedAt: 0,
      operations: [
        op('H', 0, [0], undefined, undefined, 'Enter |+⟩ superposition'),
        op('Z', 1, [0], undefined, undefined, 'Apply π phase flip → |−⟩'),
        op('H', 2, [0], undefined, undefined, 'Interfere amplitudes back to |1⟩'),
      ],
    },
  },
  {
    id: 'teleportation',
    code: 'EXP-06',
    name: 'Quantum Teleportation Demo',
    category: 'algorithm',
    tagline: 'Coherent deferred-measurement transfer q0 → q2',
    explanation:
      'Prepares an arbitrary test state RY(1.1) on q0, shares a Bell pair between q1 and q2, applies Alice’s Bell-basis gates, and uses coherent controlled corrections to transfer q0’s state onto q2.',
    circuit: buildTeleportationCircuit(1.1),
  },
  {
    id: 'grover-2q',
    code: 'EXP-07',
    name: 'Grover Search Demo (|11⟩)',
    category: 'algorithm',
    tagline: '100% amplification in 1 oracle+diffusion iteration',
    explanation:
      'Searches 4 computational states for target |11⟩. One CZ oracle phase flip plus one Grover diffusion operator amplifies |11⟩ from 25% to exactly 100%.',
    circuit: buildGrover2QCircuit('11'),
  },
];

export function buildBellStateCircuit(bell: 'phi+' | 'phi-' | 'psi+' | 'psi-'): QuantumCircuit {
  const ops: CircuitOperation[] = [];
  if (bell === 'phi-' || bell === 'psi-') {
    ops.push(op('X', 0, [0], undefined, undefined, 'Prepare q0 = |1⟩ for minus phase'));
  }
  if (bell === 'psi+' || bell === 'psi-') {
    ops.push(op('X', 0, [1], undefined, undefined, 'Prepare q1 = |1⟩ for anti-correlated pair'));
  }
  ops.push(op('H', 1, [0], undefined, undefined, 'Hadamard creates superposition'));
  ops.push(op('CNOT', 2, [1], [0], undefined, 'CNOT entangles q0 and q1'));
  const labels = {
    'phi+': '|Φ⁺⟩ = (|00⟩ + |11⟩)/√2',
    'phi-': '|Φ⁻⟩ = (|00⟩ − |11⟩)/√2',
    'psi+': '|Ψ⁺⟩ = (|01⟩ + |10⟩)/√2',
    'psi-': '|Ψ⁻⟩ = (|01⟩ − |10⟩)/√2',
  };
  return {
    id: `bell-${bell}`,
    name: `Bell State ${labels[bell].split(' ')[0]}`,
    description: labels[bell],
    numQubits: 2,
    initialBits: [0, 0],
    updatedAt: Date.now(),
    operations: ops,
  };
}

export function buildDeutschJozsaCircuit(oracleType: 'constant0' | 'constant1' | 'balanced-cx' | 'balanced-both'): QuantumCircuit {
  // q0, q1 = query register; q2 = ancilla initialized via X then H to |−⟩
  const ops: CircuitOperation[] = [
    op('X', 0, [2], undefined, undefined, 'Prepare ancilla |1⟩'),
    op('H', 1, [0], undefined, undefined, 'Superpose input q0'),
    op('H', 1, [1], undefined, undefined, 'Superpose input q1'),
    op('H', 1, [2], undefined, undefined, 'Place ancilla in |−⟩'),
  ];
  let col = 2;
  if (oracleType === 'constant1') {
    ops.push(op('X', col++, [2], undefined, undefined, 'Oracle f(x)=1 flips ancilla'));
  } else if (oracleType === 'balanced-cx') {
    ops.push(op('CNOT', col++, [2], [0], undefined, 'Oracle f(x)=x0'));
  } else if (oracleType === 'balanced-both') {
    ops.push(op('CNOT', col++, [2], [0], undefined, 'Oracle f(x)=x0 ⊕ x1'));
    ops.push(op('CNOT', col++, [2], [1], undefined, 'Oracle second parity term'));
  } else {
    ops.push(op('I', col++, [0], undefined, undefined, 'Oracle f(x)=0 (identity)'));
  }
  ops.push(op('H', col, [0], undefined, undefined, 'Interference readout H on q0'));
  ops.push(op('H', col, [1], undefined, undefined, 'Interference readout H on q1'));

  return {
    id: `dj-${oracleType}`,
    name: `Deutsch–Jozsa (${oracleType})`,
    description: 'Constant oracle yields |00⟩ on query register (q0,q1); balanced yields non-|00⟩.',
    numQubits: 3,
    initialBits: [0, 0, 0],
    updatedAt: Date.now(),
    operations: ops,
  };
}

export function buildGrover2QCircuit(target: '00' | '01' | '10' | '11', iterations = 1): QuantumCircuit {
  const ops: CircuitOperation[] = [
    op('H', 0, [0], undefined, undefined, 'Uniform superposition'),
    op('H', 0, [1], undefined, undefined, 'Uniform superposition'),
  ];
  let col = 1;
  for (let it = 0; it < iterations; it++) {
    // Phase oracle marking `target`
    if (target[0] === '0') ops.push(op('X', col, [0], undefined, undefined, 'Map target bit to |1⟩'));
    if (target[1] === '0') ops.push(op('X', col, [1], undefined, undefined, 'Map target bit to |1⟩'));
    if (target.includes('0')) col++;
    ops.push(op('CZ', col++, [1], [0], undefined, `Oracle phase-flips |${target}⟩`));
    if (target[0] === '0') ops.push(op('X', col, [0], undefined, undefined, 'Uncompute X'));
    if (target[1] === '0') ops.push(op('X', col, [1], undefined, undefined, 'Uncompute X'));
    if (target.includes('0')) col++;

    // Diffusion operator H⊗H -> X⊗X -> CZ -> X⊗X -> H⊗H
    ops.push(op('H', col, [0]));
    ops.push(op('H', col, [1]));
    col++;
    ops.push(op('X', col, [0]));
    ops.push(op('X', col, [1]));
    col++;
    ops.push(op('CZ', col++, [1], [0], undefined, 'Diffusion reflection about |00⟩'));
    ops.push(op('X', col, [0]));
    ops.push(op('X', col, [1]));
    col++;
    ops.push(op('H', col, [0]));
    ops.push(op('H', col, [1]));
    col++;
  }
  return {
    id: `grover-2q-${target}-i${iterations}`,
    name: `Grover 2Q → |${target}⟩ (${iterations} iter)`,
    description: `Amplitude amplification marking |${target}⟩ over ${iterations} iteration(s).`,
    numQubits: 2,
    initialBits: [0, 0],
    updatedAt: Date.now(),
    operations: ops,
  };
}

export function buildQft3Circuit(initialBits: [number, number, number] = [0, 0, 1]): QuantumCircuit {
  // Exact 3-qubit Quantum Fourier Transform using H, S/RZ controlled decomposition, and SWAP
  // Using CZ/RZ exact phase approximation via controlled-RZ identity:
  // CRZ(theta) = RZ(theta/2) on target -> CNOT -> RZ(-theta/2) on target -> CNOT
  const ops: CircuitOperation[] = [];
  let col = 0;

  const addControlledPhase = (ctrl: number, tgt: number, angle: number, label: string) => {
    ops.push(op('RZ', col++, [ctrl], undefined, angle / 2, label));
    ops.push(op('RZ', col - 1, [tgt], undefined, angle / 2));
    ops.push(op('CNOT', col++, [tgt], [ctrl]));
    ops.push(op('RZ', col++, [tgt], undefined, -angle / 2));
    ops.push(op('CNOT', col++, [tgt], [ctrl]));
  };

  ops.push(op('H', col++, [0], undefined, undefined, 'Hadamard on MSB q0'));
  addControlledPhase(1, 0, Math.PI / 2, 'Controlled-S (π/2) from q1 → q0');
  addControlledPhase(2, 0, Math.PI / 4, 'Controlled-T (π/4) from q2 → q0');

  ops.push(op('H', col++, [1], undefined, undefined, 'Hadamard on q1'));
  addControlledPhase(2, 1, Math.PI / 2, 'Controlled-S (π/2) from q2 → q1');

  ops.push(op('H', col++, [2], undefined, undefined, 'Hadamard on LSB q2'));
  ops.push(op('SWAP', col++, [0, 2], undefined, undefined, 'Bit-reversal SWAP(q0, q2)'));

  return {
    id: `qft3-${initialBits.join('')}`,
    name: `3-Qubit QFT |${initialBits.join('')}⟩`,
    description: 'Maps computational basis input into Fourier-basis relative phases.',
    numQubits: 3,
    initialBits: [...initialBits],
    updatedAt: Date.now(),
    operations: ops,
  };
}

export function buildTeleportationCircuit(theta = 1.1): QuantumCircuit {
  // q0 = Alice's payload, q1 = Alice's Bell half, q2 = Bob's destination qubit
  return {
    id: `teleport-${theta.toFixed(2)}`,
    name: 'Quantum Teleportation (Deferred)',
    description: 'Coherently transfers RY(θ)|0⟩ from q0 to q2 using a Bell pair (q1, q2).',
    numQubits: 3,
    initialBits: [0, 0, 0],
    updatedAt: Date.now(),
    operations: [
      op('RY', 0, [0], undefined, theta, 'Prepare payload state |ψ⟩ on q0'),
      op('H', 0, [1], undefined, undefined, 'Create Bell pair (q1, q2)'),
      op('CNOT', 1, [2], [1], undefined, 'Entangle Alice q1 & Bob q2'),
      op('CNOT', 2, [1], [0], undefined, 'Bell measurement step 1'),
      op('H', 3, [0], undefined, undefined, 'Bell measurement step 2'),
      op('CNOT', 4, [2], [1], undefined, 'Coherent X correction q1 → q2'),
      op('CZ', 5, [2], [0], undefined, 'Coherent Z correction q0 → q2'),
    ],
  };
}

export function buildQpe3Circuit(phaseDenominator: 2 | 4 | 8 = 4): QuantumCircuit {
  // q0, q1 = 2-bit phase readout register (q0 MSB, q1 LSB); q2 = eigenstate |1⟩ of U = P(2π/denom)
  // After controlled-U^(2^k): state is (|0⟩+e^{i2π·2φ}|1⟩) ⊗ (|0⟩+e^{i2π·φ}|1⟩) / 2
  // Applying 2-qubit IQFT maps |2φ⟩_2 directly to |q0 q1⟩ = binary(4·φ)!
  const phi = (2 * Math.PI) / phaseDenominator;
  const ops: CircuitOperation[] = [
    op('X', 0, [2], undefined, undefined, 'Prepare eigenstate |1⟩ on q2'),
    op('H', 0, [0], undefined, undefined, 'Superpose counting qubit q0 (MSB)'),
    op('H', 0, [1], undefined, undefined, 'Superpose counting qubit q1 (LSB)'),
  ];
  let col = 1;
  const addCP = (ctrl: number, tgt: number, ang: number, note?: string) => {
    ops.push(op('RZ', col++, [ctrl], undefined, ang / 2, note));
    ops.push(op('RZ', col - 1, [tgt], undefined, ang / 2));
    ops.push(op('CNOT', col++, [tgt], [ctrl]));
    ops.push(op('RZ', col++, [tgt], undefined, -ang / 2));
    ops.push(op('CNOT', col++, [tgt], [ctrl]));
  };
  // After H on q0, q1: q0 carries e^{i·2φ}, q1 carries e^{i·φ} => SWAP gives q1=2φ, q0=φ for standard IQFT
  addCP(1, 2, phi, `Controlled-U (φ = 2π/${phaseDenominator}) from q1`);
  addCP(0, 2, 2 * phi, 'Controlled-U² from q0');

  // Exact inverse 2-qubit QFT on (q0, q1): SWAP -> H(q1) -> CP(-π/2)(q0, q1) -> H(q0)
  ops.push(op('SWAP', col++, [0, 1], undefined, undefined, 'Bit-reversal for IQFT'));
  ops.push(op('H', col++, [1], undefined, undefined, 'IQFT H on q1'));
  addCP(0, 1, -Math.PI / 2, 'IQFT controlled-phase (−π/2)');
  ops.push(op('H', col++, [0], undefined, undefined, 'IQFT H on q0'));

  return {
    id: `qpe3-d${phaseDenominator}`,
    name: `QPE (φ = 1/${phaseDenominator})`,
    description: `Estimates eigenphase φ = 1/${phaseDenominator} onto counting register (q0, q1).`,
    numQubits: 3,
    initialBits: [0, 0, 0],
    updatedAt: Date.now(),
    operations: ops,
  };
}
