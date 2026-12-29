export interface ProcessorComponentSpec {
  id: 'shield' | 'flanges' | 'coax' | 'attenuators' | 'qpu-die' | 'resonators' | 'readout';
  code: string;
  name: string;
  layer: string;
  tempLabel: string;
  accentHex: string;
  summary: string;
  physicsRole: string;
  educationalSpecs: string[];
  decoherenceNote: string;
}

export const PROCESSOR_COMPONENTS: ProcessorComponentSpec[] = [
  {
    id: 'shield',
    code: 'HW-01',
    name: 'Cryogenic Magnetic Shielding Can',
    layer: 'Outer Stage',
    tempLabel: 'Conceptual ~4 K – 50 K Outer',
    accentHex: '#91A6AE',
    summary:
      'Multi-layer mu-metal and aluminum thermal radiation shields isolating the superconducting chip from stray magnetic flux and infrared photons.',
    physicsRole: 'Prevents ambient electromagnetic noise from inducing quasiparticle generation and phase decoherence.',
    educationalSpecs: [
      'Typical concentric cans reduce blackbody IR load onto the mixing chamber.',
      'Mu-metal outer sleeves attenuate Earth and laboratory magnetic fields.',
    ],
    decoherenceNote: 'Magnetic shielding mitigates flux-noise dephasing (T₂) in tunable transmon architectures.',
  },
  {
    id: 'flanges',
    code: 'HW-02',
    name: 'Gold-Plated Dilution Refrigerator Stages',
    layer: 'Thermal Stack',
    tempLabel: 'Conceptual 50 K → 4 K → 800 mK → 15 mK',
    accentHex: '#EAB308',
    summary:
      'Cascaded oxygen-free high-conductivity (OFHC) copper plates plated in gold to prevent oxidation and maximize thermal anchoring between temperature tiers.',
    physicsRole: 'Progressive thermalization step-down from room temperature to millikelvin base plate (~10–20 mK in real dilution fridges).',
    educationalSpecs: [
      '50 K & 4 K stages anchored to pulse-tube cryocoolers.',
      'Still (~800 mK), Cold Plate (~100 mK), and Mixing Chamber (~15 mK).',
    ],
    decoherenceNote: 'At ~15 mK, k_B T ≪ ℏω_01 for ~5 GHz transmon qubits, keeping thermal excitation populations minimal.',
  },
  {
    id: 'coax',
    code: 'HW-03',
    name: 'Microwave Coaxial Control Lines',
    layer: 'Interconnects',
    tempLabel: 'RF / GHz Drive & Flux Paths',
    accentHex: '#52C9E8',
    summary:
      'Semi-rigid coaxial harnesses carrying shaped microwave pulses (typically 4–8 GHz in transmon systems) down from room-temperature AWG electronics to the QPU.',
    physicsRole: 'Deliver single-qubit rotation pulses (RX/RY), two-qubit flux/cross-resonance drives, and readout probe tones.',
    educationalSpecs: [
      'Stainless-steel and NbTi superconducting coax balance RF loss against heat conduction.',
      'Each stage thermalizes the outer conductor via bulkhead clamps.',
    ],
    decoherenceNote: 'Attenuation and low-pass filtering prevent room-temperature thermal noise (300 K) from leaking to the chip.',
  },
  {
    id: 'attenuators',
    code: 'HW-04',
    name: 'Cryogenic Attenuators & Circulators',
    layer: 'Signal Conditioning',
    tempLabel: 'Inline Thermal Noise Suppression',
    accentHex: '#F59E0B',
    summary:
      'Cascade of discrete microwave attenuators (often ~20 dB steps) and cryogenic ferrite circulators/isolators on output readout lines.',
    physicsRole: 'Suppresses thermal photons from warmer stages on input lines and blocks amplifier back-action noise on readout lines.',
    educationalSpecs: [
      'Input lines typically carry ~50–60 dB total attenuation distributed across plates.',
      'Output lines route through traveling-wave parametric or HEMT amplifiers.',
    ],
    decoherenceNote: 'Photon shot noise inside readout resonators is a major limit to pure dephasing times (T_φ).',
  },
  {
    id: 'qpu-die',
    code: 'HW-05',
    name: 'Superconducting QPU Sapphire/Silicon Die',
    layer: 'Base Plate (QPU Core)',
    tempLabel: 'Conceptual Base ~15 mK',
    accentHex: '#42D6B0',
    summary:
      'Patterned superconducting thin-film (e.g., Aluminum/Niobium/Tantalum) processor die housing capacitive shunts, Josephson junctions, and coupling buses.',
    physicsRole: 'Implements anharmonic artificial atoms (transmons) whose lowest two energy levels |0⟩ and |1⟩ encode qubits.',
    educationalSpecs: [
      'This 3D model depicts a conceptual 16-node lattice layout for clarity.',
      'Actual physical specs vary widely across IBM, Google, Rigetti, and academic devices.',
    ],
    decoherenceNote: 'Dielectric loss at metal-substrate and metal-air interfaces typically limits energy relaxation time T₁.',
  },
  {
    id: 'resonators',
    code: 'HW-06',
    name: 'Josephson Junctions & Coupling Buses',
    layer: 'Qubit Plane',
    tempLabel: 'Anharmonic Oscillator Nodes',
    accentHex: '#42D6B0',
    summary:
      'Non-linear inductive Al/AlOₓ/Al Josephson junctions paired with capacitive islands creating unequal energy level spacing (anharmonicity).',
    physicsRole: 'Isolates the |0⟩↔|1⟩ transition from higher |2⟩ states so selective microwave pulses drive coherent single- and two-qubit gates.',
    educationalSpecs: [
      'Anharmonicity allows nanosecond-scale shaped DRAG pulses to suppress leakage.',
      'Nearest-neighbor microwave couplers mediate entangling CZ / iSWAP / CR interactions.',
    ],
    decoherenceNote: 'Two-level system (TLS) defects inside oxide barriers contribute stochastic T₁ fluctuations.',
  },
  {
    id: 'readout',
    code: 'HW-07',
    name: 'Dispersive Readout Resonators',
    layer: 'Readout Bus',
    tempLabel: 'Frequency-Multiplexed Feedline',
    accentHex: '#52C9E8',
    summary:
      'Coplanar waveguide microwave resonators coupled to each qubit so the resonator’s resonant frequency shifts depending on whether the qubit is |0⟩ or |1⟩.',
    physicsRole: 'Enables non-destructive projective readout via microwave transmission phase/amplitude demodulation (I/Q plane).',
    educationalSpecs: [
      'Multiple qubits share one readout feedline using distinct GHz frequencies.',
      'Purcell filters protect qubits from spontaneous decay through the feedline.',
    ],
    decoherenceNote: 'Assignment fidelity is reduced by T₁ decay during readout and overlapping I/Q Gaussian distributions.',
  },
];
