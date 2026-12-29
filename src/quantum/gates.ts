import { C0, C1, CI, CNI, cExpI, cScale, fmtComplex, fmtRadians, type Complex } from './complex.ts';

export type SingleGateType = 'I' | 'X' | 'Y' | 'Z' | 'H' | 'S' | 'T' | 'RX' | 'RY' | 'RZ';
export type MultiGateType = 'CNOT' | 'CZ' | 'SWAP' | 'TOFFOLI';
export type GateType = SingleGateType | MultiGateType;

export interface GateMetadata {
  type: GateType;
  label: string;
  name: string;
  category: 'pauli' | 'clifford' | 'phase' | 'rotation' | 'multi';
  qubitsRequired: 1 | 2 | 3;
  parameterized: boolean;
  defaultAngle?: number;
  accentHex: string;
  summary: string;
  mathNote: string;
  matrixFormula: string;
}

export const INV_SQRT2 = 1 / Math.SQRT2;

export const GATE_META: Record<GateType, GateMetadata> = {
  I: {
    type: 'I',
    label: 'I',
    name: 'Identity',
    category: 'pauli',
    qubitsRequired: 1,
    parameterized: false,
    accentHex: '#91A6AE',
    summary: 'Leaves the target qubit unchanged; useful as an explicit timing slot or reference step.',
    mathNote: 'I|ψ⟩ = |ψ⟩',
    matrixFormula: '[[1, 0], [0, 1]]',
  },
  X: {
    type: 'X',
    label: 'X',
    name: 'Pauli-X (Bit Flip)',
    category: 'pauli',
    qubitsRequired: 1,
    parameterized: false,
    accentHex: '#42D6B0',
    summary: 'Quantum NOT gate. Rotates the Bloch vector by π radians about the X-axis, swapping |0⟩ and |1⟩.',
    mathNote: 'X|0⟩ = |1⟩,  X|1⟩ = |0⟩',
    matrixFormula: '[[0, 1], [1, 0]]',
  },
  Y: {
    type: 'Y',
    label: 'Y',
    name: 'Pauli-Y',
    category: 'pauli',
    qubitsRequired: 1,
    parameterized: false,
    accentHex: '#42D6B0',
    summary: 'Rotates the Bloch vector by π radians about the Y-axis, combining bit flip and phase flip.',
    mathNote: 'Y|0⟩ = i|1⟩,  Y|1⟩ = −i|0⟩',
    matrixFormula: '[[0, −i], [i, 0]]',
  },
  Z: {
    type: 'Z',
    label: 'Z',
    name: 'Pauli-Z (Phase Flip)',
    category: 'pauli',
    qubitsRequired: 1,
    parameterized: false,
    accentHex: '#52C9E8',
    summary: 'Leaves |0⟩ unchanged and negates the phase of |1⟩. Equivalent to RZ(π) up to global phase.',
    mathNote: 'Z|0⟩ = |0⟩,  Z|1⟩ = −|1⟩',
    matrixFormula: '[[1, 0], [0, −1]]',
  },
  H: {
    type: 'H',
    label: 'H',
    name: 'Hadamard',
    category: 'clifford',
    qubitsRequired: 1,
    parameterized: false,
    accentHex: '#42D6B0',
    summary: 'Maps computational basis states to equal superpositions |+⟩ and |−⟩; self-inverse (H² = I).',
    mathNote: 'H|0⟩ = (|0⟩ + |1⟩)/√2,  H|1⟩ = (|0⟩ − |1⟩)/√2',
    matrixFormula: '(1/√2)·[[1, 1], [1, −1]]',
  },
  S: {
    type: 'S',
    label: 'S',
    name: 'Phase (√Z)',
    category: 'phase',
    qubitsRequired: 1,
    parameterized: false,
    accentHex: '#52C9E8',
    summary: 'Applies a quarter-turn (π/2) relative phase shift to |1⟩. Note that S² = Z.',
    mathNote: 'S|0⟩ = |0⟩,  S|1⟩ = i|1⟩',
    matrixFormula: '[[1, 0], [0, i]]',
  },
  T: {
    type: 'T',
    label: 'T',
    name: 'T Gate (π/8)',
    category: 'phase',
    qubitsRequired: 1,
    parameterized: false,
    accentHex: '#52C9E8',
    summary: 'Applies a π/4 relative phase shift to |1⟩. Together with Clifford gates, enables universal quantum computation.',
    mathNote: 'T|0⟩ = |0⟩,  T|1⟩ = e^(iπ/4)|1⟩  (T² = S)',
    matrixFormula: '[[1, 0], [0, e^(iπ/4)]]',
  },
  RX: {
    type: 'RX',
    label: 'RX',
    name: 'Rotation-X (θ)',
    category: 'rotation',
    qubitsRequired: 1,
    parameterized: true,
    defaultAngle: Math.PI / 2,
    accentHex: '#F59E0B',
    summary: 'Continuous rotation by angle θ radians around the Bloch sphere X-axis.',
    mathNote: 'RX(θ) = exp(−iθX/2)',
    matrixFormula: '[[cos(θ/2), −i·sin(θ/2)], [−i·sin(θ/2), cos(θ/2)]]',
  },
  RY: {
    type: 'RY',
    label: 'RY',
    name: 'Rotation-Y (θ)',
    category: 'rotation',
    qubitsRequired: 1,
    parameterized: true,
    defaultAngle: Math.PI / 2,
    accentHex: '#F59E0B',
    summary: 'Continuous rotation by angle θ radians around the Bloch sphere Y-axis (real amplitudes).',
    mathNote: 'RY(θ) = exp(−iθY/2)',
    matrixFormula: '[[cos(θ/2), −sin(θ/2)], [sin(θ/2), cos(θ/2)]]',
  },
  RZ: {
    type: 'RZ',
    label: 'RZ',
    name: 'Rotation-Z (θ)',
    category: 'rotation',
    qubitsRequired: 1,
    parameterized: true,
    defaultAngle: Math.PI / 2,
    accentHex: '#F59E0B',
    summary: 'Continuous phase rotation by angle θ radians around the Bloch sphere Z-axis.',
    mathNote: 'RZ(θ) = exp(−iθZ/2)',
    matrixFormula: '[[e^(−iθ/2), 0], [0, e^(iθ/2)]]',
  },
  CNOT: {
    type: 'CNOT',
    label: 'CX',
    name: 'Controlled-NOT',
    category: 'multi',
    qubitsRequired: 2,
    parameterized: false,
    accentHex: '#38BDF8',
    summary: 'Flips the target qubit iff the control qubit is |1⟩. Fundamental entangling two-qubit gate.',
    mathNote: 'CNOT|c,t⟩ = |c, t ⊕ c⟩',
    matrixFormula: 'diag(I, X)  [4×4 unitary]',
  },
  CZ: {
    type: 'CZ',
    label: 'CZ',
    name: 'Controlled-Z',
    category: 'multi',
    qubitsRequired: 2,
    parameterized: false,
    accentHex: '#38BDF8',
    summary: 'Symmetric two-qubit phase gate applying −1 phase iff both qubits are in |11⟩.',
    mathNote: 'CZ|11⟩ = −|11⟩; leaves |00⟩, |01⟩, |10⟩ invariant',
    matrixFormula: 'diag(1, 1, 1, −1)',
  },
  SWAP: {
    type: 'SWAP',
    label: 'SW',
    name: 'SWAP',
    category: 'multi',
    qubitsRequired: 2,
    parameterized: false,
    accentHex: '#818CF8',
    summary: 'Exchanges the quantum states of two qubits; equivalent to 3 alternating CNOT gates.',
    mathNote: 'SWAP|a,b⟩ = |b,a⟩',
    matrixFormula: '[[1,0,0,0],[0,0,1,0],[0,1,0,0],[0,0,0,1]]',
  },
  TOFFOLI: {
    type: 'TOFFOLI',
    label: 'CCX',
    name: 'Toffoli (CCNOT)',
    category: 'multi',
    qubitsRequired: 3,
    parameterized: false,
    accentHex: '#A78BFA',
    summary: 'Three-qubit controlled-controlled-NOT gate. Flips target iff both controls are |1⟩. Universal for classical reversible logic.',
    mathNote: 'CCX|a,b,c⟩ = |a, b, c ⊕ (a∧b)⟩',
    matrixFormula: 'diag(I₆, X)  [8×8 unitary]',
  },
};

export const SINGLE_GATES: SingleGateType[] = ['I', 'X', 'Y', 'Z', 'H', 'S', 'T', 'RX', 'RY', 'RZ'];
export const MULTI_GATES: MultiGateType[] = ['CNOT', 'CZ', 'SWAP', 'TOFFOLI'];
export const ALL_GATES: GateType[] = [...SINGLE_GATES, ...MULTI_GATES];

/** Returns exact 2×2 unitary matrix [[u00, u01], [u10, u11]] for single-qubit gates */
export function getSingleQubitMatrix(
  type: SingleGateType,
  angle = Math.PI / 2,
): [[Complex, Complex], [Complex, Complex]] {
  switch (type) {
    case 'I':
      return [[C1, C0], [C0, C1]];
    case 'X':
      return [[C0, C1], [C1, C0]];
    case 'Y':
      return [[C0, CNI], [CI, C0]];
    case 'Z':
      return [[C1, C0], [C0, { re: -1, im: 0 }]];
    case 'H':
      return [
        [cScale(C1, INV_SQRT2), cScale(C1, INV_SQRT2)],
        [cScale(C1, INV_SQRT2), cScale(C1, -INV_SQRT2)],
      ];
    case 'S':
      return [[C1, C0], [C0, CI]];
    case 'T':
      return [[C1, C0], [C0, cExpI(Math.PI / 4)]];
    case 'RX': {
      const c = Math.cos(angle / 2);
      const s = Math.sin(angle / 2);
      return [
        [{ re: c, im: 0 }, { re: 0, im: -s }],
        [{ re: 0, im: -s }, { re: c, im: 0 }],
      ];
    }
    case 'RY': {
      const c = Math.cos(angle / 2);
      const s = Math.sin(angle / 2);
      return [
        [{ re: c, im: 0 }, { re: -s, im: 0 }],
        [{ re: s, im: 0 }, { re: c, im: 0 }],
      ];
    }
    case 'RZ':
      return [[cExpI(-angle / 2), C0], [C0, cExpI(angle / 2)]];
  }
}

export function formatGateMatrixRows(type: GateType, angle?: number): string[][] {
  if (SINGLE_GATES.includes(type as SingleGateType)) {
    const m = getSingleQubitMatrix(type as SingleGateType, angle ?? GATE_META[type].defaultAngle ?? Math.PI / 2);
    return [
      [fmtComplex(m[0][0]), fmtComplex(m[0][1])],
      [fmtComplex(m[1][0]), fmtComplex(m[1][1])],
    ];
  }
  if (type === 'CNOT') {
    return [
      ['1', '0', '0', '0'],
      ['0', '1', '0', '0'],
      ['0', '0', '0', '1'],
      ['0', '0', '1', '0'],
    ];
  }
  if (type === 'CZ') {
    return [
      ['1', '0', '0', '0'],
      ['0', '1', '0', '0'],
      ['0', '0', '1', '0'],
      ['0', '0', '0', '-1'],
    ];
  }
  if (type === 'SWAP') {
    return [
      ['1', '0', '0', '0'],
      ['0', '0', '1', '0'],
      ['0', '1', '0', '0'],
      ['0', '0', '0', '1'],
    ];
  }
  return [
    ['I₆', '0'],
    ['0', 'X'],
  ];
}

export function formatGateLabel(type: GateType, angle?: number): string {
  if (GATE_META[type].parameterized && angle !== undefined) {
    return `${type}(${fmtRadians(angle)})`;
  }
  return GATE_META[type].label;
}
