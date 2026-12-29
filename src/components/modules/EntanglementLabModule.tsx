import { useMemo, useState } from 'react';
import { fmtComplex } from '../../quantum/complex';
import { sampleMeasurements, simulateCircuit, type ShotResult } from '../../quantum/engine';
import { buildBellStateCircuit } from '../../quantum/presets';
import { CircuitDiagram } from '../shared/CircuitDiagram';
import { ProbabilityChart } from '../shared/ProbabilityChart';
import { BlochSphere3D } from '../three/BlochSphere3D';

export function EntanglementLabModule() {
  const [bell, setBell] = useState<'phi+' | 'phi-' | 'psi+' | 'psi-'>('phi+');
  const [entangler, setEntangler] = useState<'CNOT' | 'CZ' | 'NONE'>('CNOT');
  const [preRot, setPreRot] = useState(Math.PI / 2); // RY angle on q0 controlling entanglement strength!
  const [shots, setShots] = useState<ShotResult | null>(null);

  const circuit = useMemo(() => {
    const base = buildBellStateCircuit(bell);
    const ops = base.operations.filter((o) => o.gate !== 'H' && o.gate !== 'CNOT');
    ops.push({
      id: 'ent-ry-q0',
      gate: 'RY',
      column: 1,
      targets: [0],
      angle: preRot,
      note: 'Tunes superposition bias and therefore entanglement concurrence C = |sin(θ)|',
    });
    if (entangler !== 'NONE') {
      ops.push({
        id: 'ent-gate',
        gate: entangler,
        column: 2,
        controls: [0],
        targets: [1],
      });
    }
    return {
      ...base,
      name: `2-Qubit Lab (${bell.toUpperCase()} · ${entangler})`,
      operations: ops,
    };
  }, [bell, entangler, preRot]);

  const sim = useMemo(() => simulateCircuit(circuit), [circuit]);
  const conc = sim.concurrence2Q ?? 0;
  const entropy = sim.bloch[0].entropyBits;

  return (
    <div className="q-scroll h-full overflow-y-auto p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-mono-sci text-[10px] tracking-[0.18em] text-[#52C9E8] uppercase">
            Module 07 · Non-Separable Two-Qubit Correlations
          </div>
          <h2 className="mt-0.5 font-display text-xl font-semibold text-[#E7F2F4]">
            Quantum Entanglement Lab
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShots(sampleMeasurements(sim.probabilities, 2, 1024))}
          className="rounded-xl bg-[#42D6B0] px-4 py-2 text-xs font-semibold text-[#04090C] hover:bg-[#5eead4]"
        >
          Run 1,024 Correlated Shots
        </button>
      </div>

      {/* Controls */}
      <div className="q-glass-card grid gap-4 rounded-2xl p-4 lg:grid-cols-3">
        <div className="space-y-1.5">
          <div className="font-mono-sci text-[9.5px] text-[#91A6AE] uppercase">Bell Basis Target</div>
          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                { id: 'phi+', label: '|Φ⁺⟩' },
                { id: 'phi-', label: '|Φ⁻⟩' },
                { id: 'psi+', label: '|Ψ⁺⟩' },
                { id: 'psi-', label: '|Ψ⁻⟩' },
              ] as const
            ).map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setBell(b.id);
                  setPreRot(Math.PI / 2);
                  setEntangler('CNOT');
                  setShots(null);
                }}
                className={`rounded-lg border py-1.5 font-mono-sci text-xs transition ${
                  bell === b.id
                    ? 'border-[#42D6B0] bg-[#42D6B0]/15 text-[#E7F2F4]'
                    : 'border-[#213A40] bg-[#04090C] text-[#91A6AE] hover:text-[#E7F2F4]'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="font-mono-sci text-[9.5px] text-[#91A6AE] uppercase">Entangling Gate</div>
          <div className="grid grid-cols-3 gap-1.5">
            {(['CNOT', 'CZ', 'NONE'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  setEntangler(g);
                  setShots(null);
                }}
                className={`rounded-lg border py-1.5 font-mono-sci text-[11px] transition ${
                  entangler === g
                    ? 'border-[#52C9E8] bg-[#52C9E8]/15 text-[#52C9E8]'
                    : 'border-[#213A40] bg-[#04090C] text-[#91A6AE] hover:text-[#E7F2F4]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <label className="space-y-1.5">
          <div className="flex justify-between font-mono-sci text-[9.5px]">
            <span className="text-[#91A6AE] uppercase">Superposition Angle θ (RY on q0)</span>
            <span className="text-[#42D6B0]">{(preRot / Math.PI).toFixed(2)}π</span>
          </div>
          <input
            type="range"
            min={0}
            max={Math.PI}
            step={0.05}
            value={preRot}
            onChange={(e) => {
              setPreRot(Number(e.target.value));
              setShots(null);
            }}
            className="q-range w-full"
          />
          <div className="text-[10px] text-[#91A6AE]">
            At θ = 0 or π state is separable (C=0); at θ = π/2 with CNOT it is maximally entangled (C=1).
          </div>
        </label>
      </div>

      {/* Metrics */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="q-glass-card rounded-2xl p-4">
          <div className="font-mono-sci text-[9px] text-[#91A6AE] uppercase">Wootters Concurrence C</div>
          <div className="mt-1 font-display text-2xl font-bold text-[#42D6B0]">{conc.toFixed(4)}</div>
          <div className="text-[10.5px] text-[#91A6AE]">0 = separable · 1 = maximally entangled</div>
        </div>
        <div className="q-glass-card rounded-2xl p-4">
          <div className="font-mono-sci text-[9px] text-[#91A6AE] uppercase">Von Neumann Entropy S(ρ_A)</div>
          <div className="mt-1 font-display text-2xl font-bold text-[#52C9E8]">{entropy.toFixed(4)} bits</div>
          <div className="text-[10.5px] text-[#91A6AE]">Subsystem uncertainty from partial trace</div>
        </div>
        <div className="q-glass-card rounded-2xl p-4">
          <div className="font-mono-sci text-[9px] text-[#91A6AE] uppercase">Subsystem Purity Tr(ρ_A²)</div>
          <div className="mt-1 font-display text-2xl font-bold text-[#E7F2F4]">
            {sim.bloch[0].purity.toFixed(4)}
          </div>
          <div className="text-[10.5px] text-[#91A6AE]">1.0 = pure · 0.5 = maximally mixed</div>
        </div>
      </div>

      {/* Dual Reduced Bloch Spheres */}
      <div className="grid gap-4 lg:grid-cols-2">
        {sim.bloch.map((b) => (
          <div key={b.qubit} className="q-glass q-grid-bg h-72 overflow-hidden rounded-2xl">
            <BlochSphere3D
              x={b.x}
              y={b.y}
              z={b.z}
              purity={b.purity}
              label={`q${b.qubit} reduced state · |r|=${b.radius.toFixed(2)} · P=${b.purity.toFixed(2)}`}
            />
          </div>
        ))}
      </div>

      {/* Circuit & Joint Probability Matrix */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="q-glass-card rounded-2xl p-4 space-y-3">
          <div className="font-mono-sci text-[9.5px] text-[#42D6B0] uppercase">Active Entangling Circuit</div>
          <CircuitDiagram circuit={circuit} minColumns={4} />
          <div className="rounded-xl border border-[#213A40] bg-[#04090C] p-3 font-mono-sci text-[10.5px] text-[#E7F2F4]">
            |ψ⟩ ={' '}
            {sim.finalState
              .map((a, i) => `(${fmtComplex(a, 2)})|${i.toString(2).padStart(2, '0')}⟩`)
              .join(' + ')}
          </div>
        </div>

        <div className="q-glass-card rounded-2xl p-4 space-y-3">
          <div className="font-mono-sci text-[9.5px] text-[#52C9E8] uppercase">
            Joint Two-Qubit Probability Distribution
          </div>
          <ProbabilityChart
            numQubits={2}
            theoretical={sim.probabilities}
            sampled={shots?.frequencies ?? null}
            secondaryLabel="Correlated Shots"
          />
          <p className="text-[11px] leading-relaxed text-[#91A6AE]">
            Notice that entanglement produces strong joint correlations without enabling faster-than-light signaling (no-communication theorem): measuring q0 alone still yields a random 50/50 outcome for any Bell state.
          </p>
        </div>
      </div>
    </div>
  );
}
