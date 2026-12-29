# PROJECT QUANTUM

**BEYOND CLASSICAL COMPUTATION.**
*NEXORA // Advanced Computational Research*

An interactive **Quantum Computing & Research Laboratory** built with React, TypeScript, Vite, Three.js, React Three Fiber, Drei, and a custom decoupled state-vector quantum simulator (`src/quantum/`).

> **Scientific Accuracy Notice:** All simulations run locally on a classical TypeScript state-vector / Monte Carlo Kraus trajectory engine. PROJECT QUANTUM is not connected to physical quantum hardware, does not report real telemetry, and makes no claim of quantum advantage or quantum supremacy.

## Modules

1. **Overview — Quantum Command Centre** with interactive 3D superconducting dilution-refrigerator processor centerpiece & saved experiment manager.
2. **Processor Lab** — 3D conceptual hardware architecture explorer with layer visibility toggles, pins, and decoherence engineering notes.
3. **Circuit Studio** — Drag-and-drop / click-to-place composer supporting `I, X, Y, Z, H, S, T, RX, RY, RZ, CNOT, CZ, SWAP, Toffoli` on `1–6` qubits, live matrix inspector, validation, save/load, & JSON export.
4. **Qubit Explorer** — Interactive 3D Bloch sphere mapped to exact reduced density matrix `(⟨X⟩, ⟨Y⟩, ⟨Z⟩, purity)`, basis presets, `θ/φ` sliders, and direct gate buttons.
5. **Simulation Engine** — Automated runtime validation suite executing **10 exact mathematical proof checks** (`H²=I`, `H·Z·H=X`, `T⁴=Z`, Bell entanglement/purity, Toffoli, Deutsch–Jozsa, Grover, Teleportation, QPE, norm conservation).
6. **Live Experiment** — Synchronized `RUN / PAUSE / STEP / RESET` execution across 7 presets with evolving state vectors, separated theoretical vs sampled histograms, gate matrix inspector, and Markdown report export.
7. **Entanglement Lab** — Dual reduced Bloch spheres, Wootters concurrence `C`, Von Neumann entropy `S(ρ_A)`, and correlated shot outcomes.
8. **Algorithm Library** — Working **Deutsch–Jozsa**, **Grover's Search**, **3-Qubit QFT**, **Quantum Teleportation**, and **Quantum Phase Estimation (QPE)**.
9. **Quantum Noise Lab & Error Correction Explorer** — Monte Carlo Kraus channels (`X`, `Z`, depolarizing, amplitude damping `T₁`, readout error) + interactive 5-qubit 3-data/2-ancilla bit-flip and phase-flip syndrome recovery code.
10. **Research Archive** — Curated equations and citations across all 10 categories.

## Verification & Local Development

```bash
npm install
npm run build
```
