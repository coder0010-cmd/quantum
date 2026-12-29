export type ArchiveCategory =
  | 'Quantum Fundamentals'
  | 'Qubit Mathematics'
  | 'Quantum Gates'
  | 'Quantum Circuits'
  | 'Quantum Algorithms'
  | 'Quantum Hardware'
  | 'Quantum Entanglement'
  | 'Quantum Noise'
  | 'Error Correction'
  | 'Advanced Concepts';

export interface ArchiveEntry {
  id: string;
  code: string;
  category: ArchiveCategory;
  title: string;
  equation: string;
  summary: string;
  keyPoints: string[];
  reference: string;
}

export const ARCHIVE_CATEGORIES: ArchiveCategory[] = [
  'Quantum Fundamentals',
  'Qubit Mathematics',
  'Quantum Gates',
  'Quantum Circuits',
  'Quantum Algorithms',
  'Quantum Hardware',
  'Quantum Entanglement',
  'Quantum Noise',
  'Error Correction',
  'Advanced Concepts',
];

export const ARCHIVE_ENTRIES: ArchiveEntry[] = [
  {
    id: 'qf-superposition',
    code: 'ARC-01',
    category: 'Quantum Fundamentals',
    title: 'Superposition & Born Rule',
    equation: '|ψ⟩ = α|0⟩ + β|1⟩,   |α|² + |β|² = 1',
    summary:
      'Unlike a classical bit restricted to {0, 1}, a pure qubit resides in a normalized complex linear combination of orthonormal basis states. Measurement probabilities follow the squared moduli of amplitudes (Born rule).',
    keyPoints: [
      'Global phase e^(iγ)|ψ⟩ has no observable physical effect.',
      'Relative phase arg(β/α) governs interference outcomes after basis rotations.',
    ],
    reference: 'Nielsen & Chuang, Quantum Computation and Quantum Information (Ch. 1)',
  },
  {
    id: 'qm-bloch',
    code: 'ARC-02',
    category: 'Qubit Mathematics',
    title: 'Bloch Sphere & Reduced Density Matrix',
    equation: 'ρ_A = Tr_B(|ψ⟩⟨ψ|),   r = (2Re ρ₀₁, −2Im ρ₀₁, ρ₀₀ − ρ₁₁)',
    summary:
      'Every single-qubit density operator maps uniquely to a vector r inside or on the unit Bloch sphere. Pure separable states satisfy |r| = 1 (purity Tr(ρ²) = 1); entangled subsystems shrink strictly inside the sphere (|r| < 1).',
    keyPoints: [
      'Von Neumann entropy S(ρ) = −∑ λᵢ log₂ λᵢ measures subsystem mixedness (0 to 1 bit for a qubit).',
      'Pure state parameterization: |ψ⟩ = cos(θ/2)|0⟩ + e^(iφ)sin(θ/2)|1⟩.',
    ],
    reference: 'Preskill, Lecture Notes for Ph219/CS219 (Ch. 2)',
  },
  {
    id: 'qg-unitary',
    code: 'ARC-03',
    category: 'Quantum Gates',
    title: 'Unitary Evolution & Universal Gate Sets',
    equation: 'U†U = UU† = I,   U|ψ⟩ = |ψ′⟩',
    summary:
      'Closed quantum dynamics are strictly linear and reversible, represented by unitary matrices U preserving vector norms. The Clifford group {H, S, CNOT} plus non-Clifford T (π/8) forms an approximately universal gate set.',
    keyPoints: [
      'By the Solovay–Kitaev theorem, any single-qubit unitary can be approximated efficiently using {H, T}.',
      'Pauli rotations satisfy RX(θ) = exp(−iθX/2), RY(θ) = exp(−iθY/2), RZ(θ) = exp(−iθZ/2).',
    ],
    reference: 'Nielsen & Chuang (Ch. 4) · Qiskit Textbook',
  },
  {
    id: 'qc-tensor',
    code: 'ARC-04',
    category: 'Quantum Circuits',
    title: 'Tensor Products & Exponential State Space',
    equation: '|ψ_AB⟩ ∈ ℂ² ⊗ ℂ² ≅ ℂ⁴,   dim(n qubits) = 2ⁿ',
    summary:
      'Composite quantum registers combine via the Kronecker (tensor) product. An n-qubit pure state requires 2ⁿ complex amplitudes — making exact classical state-vector simulation scale exponentially in memory and time.',
    keyPoints: [
      'This lab uses big-endian ordering |q₀q₁…qₙ₋₁⟩ where q₀ is the most significant bit.',
      'Circuit depth and two-qubit gate count drive error accumulation on noisy hardware.',
    ],
    reference: 'Mermin, Quantum Computer Science (Ch. 1–2)',
  },
  {
    id: 'qa-algorithms',
    code: 'ARC-05',
    category: 'Quantum Algorithms',
    title: 'Interference, Grover Amplification & QFT',
    equation: 'QFT|x⟩ = (1/√N) ∑_{k=0}^{N−1} e^(2πixk/N)|k⟩',
    summary:
      'Quantum algorithms harness superposition, phase kickback, and structured interference to amplify correct solution amplitudes while cancelling incorrect paths.',
    keyPoints: [
      'Deutsch–Jozsa separates constant from balanced Boolean oracles in 1 query (deterministic ideal setting).',
      'Grover search provides a quadratic O(√N) query speedup for unstructured search — classical simulation here is strictly educational.',
      'Quantum Phase Estimation combines controlled-U^(2^k) powers with an inverse QFT.',
    ],
    reference: 'Grover (1996) · Deutsch & Jozsa (1992) · Nielsen & Chuang (Ch. 5–6)',
  },
  {
    id: 'qh-superconducting',
    code: 'ARC-06',
    category: 'Quantum Hardware',
    title: 'Transmon Superconducting Processors',
    equation: 'H = 4 E_C (n − n_g)² − E_J cos(φ)',
    summary:
      'Superconducting transmon qubits operate inside dilution refrigerators (~10–20 mK) using Al/AlOₓ/Al Josephson junctions as nonlinear inductors to separate the |0⟩↔|1⟩ transition energy from |1⟩↔|2⟩.',
    keyPoints: [
      'Readout is commonly dispersive via frequency-multiplexed microwave resonators.',
      'Trade-off exists between gate speed, connectivity, crosstalk, and coherence times (T₁, T₂).',
    ],
    reference: 'Koch et al., Phys. Rev. A 76, 042319 (2007) · Krantz et al., Appl. Phys. Rev. 6, 021318 (2019)',
  },
  {
    id: 'qe-bell',
    code: 'ARC-07',
    category: 'Quantum Entanglement',
    title: 'Bell Basis & Non-Separability',
    equation: '|Φ⁺⟩ = (|00⟩ + |11⟩)/√2,   C(|ψ⟩) = 2|α₀₀α₁₁ − α₀₁α₁₀|',
    summary:
      'An entangled pure state cannot be factored into a tensor product |ψ_A⟩ ⊗ |ψ_B⟩. Wootters concurrence C ranges from 0 (separable) to 1 (maximally entangled Bell pair).',
    keyPoints: [
      'Correlation exists between measurement bases, not superluminal signaling (no-communication theorem).',
      'Teleportation requires both an entangled pair AND 2 classical bits of feedforward communication.',
    ],
    reference: 'Wootters, Phys. Rev. Lett. 80, 2245 (1998) · Horodecki et al., Rev. Mod. Phys. 81 (2009)',
  },
  {
    id: 'qn-kraus',
    code: 'ARC-08',
    category: 'Quantum Noise',
    title: 'Kraus Channels & Decoherence',
    equation: 'ℰ(ρ) = ∑_k K_k ρ K_k†,   ∑_k K_k† K_k = I',
    summary:
      'Open quantum systems interact with their environment, causing non-unitary decoherence. Energy relaxation (T₁) is modeled by amplitude damping Kraus operators; pure dephasing and Pauli channels model stochastic bit/phase errors.',
    keyPoints: [
      'Total Variation Distance TVD = ½∑|pᵢ − qᵢ| quantifies distributional drift from ideal output.',
      'Simplified i.i.d. trajectory models omit correlated crosstalk and non-Markovian noise.',
    ],
    reference: 'Nielsen & Chuang (Ch. 8 — Quantum Noise and Quantum Operations)',
  },
  {
    id: 'qec-rep',
    code: 'ARC-09',
    category: 'Error Correction',
    title: '3-Qubit Repetition Codes & Syndrome Extraction',
    equation: '|0_L⟩ = |000⟩, |1_L⟩ = |111⟩   (Bit-Flip);   |+_L⟩ = |+++⟩   (Phase-Flip)',
    summary:
      'Quantum information cannot be cloned (no-cloning theorem), so error correction spreads logical states across entangled physical qubits and measures multi-qubit parity syndromes without collapsing the encoded logical superposition.',
    keyPoints: [
      'The 3-qubit bit-flip code corrects any single X error only (vulnerable to Z phase errors).',
      'The 3-qubit phase-flip code corrects any single Z error via Hadamard basis conjugation.',
      'Full single-qubit arbitrary error protection requires ≥5 qubits (e.g., 5-qubit, Steane [[7,1,3]], or Shor 9-qubit code).',
    ],
    reference: 'Shor, Phys. Rev. A 52, R2493 (1995) · Gottesman (1997)',
  },
  {
    id: 'adv-ftqc',
    code: 'ARC-10',
    category: 'Advanced Concepts',
    title: 'Fault Tolerance & Logical Error Thresholds',
    equation: 'p_L ≈ C · (p / p_th)^((d+1)/2)',
    summary:
      'Fault-tolerant quantum computation encodes logical qubits into high-distance topological codes (such as surface codes) where error-correction cycles themselves are noisy. Below the threshold p_th, increasing code distance d suppresses logical error exponentially.',
    keyPoints: [
      'Current NISQ devices trade off limited qubit counts against physical error rates.',
      'Active research focuses on qLDPC codes, magic-state distillation, and real-time syndrome decoders.',
    ],
    reference: 'Fowler et al., Phys. Rev. A 86, 032324 (2012) · IBM Quantum & Google Quantum AI Documentation',
  },
];
