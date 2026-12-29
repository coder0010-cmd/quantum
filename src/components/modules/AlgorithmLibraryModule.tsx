import { ArrowUpRight, Play } from 'lucide-react';
import { useMemo, useState } from 'react';
import { fmtComplex } from '../../quantum/complex';
import {
  sampleMeasurements,
  simulateCircuit,
  type QuantumCircuit,
  type ShotResult,
} from '../../quantum/engine';
import {
  buildDeutschJozsaCircuit,
  buildGrover2QCircuit,
  buildQpe3Circuit,
  buildQft3Circuit,
  buildTeleportationCircuit,
} from '../../quantum/presets';
import { CircuitDiagram } from '../shared/CircuitDiagram';
import { ProbabilityChart } from '../shared/ProbabilityChart';

type AlgoId = 'dj' | 'grover' | 'qft' | 'teleport' | 'qpe';

interface AlgorithmLibraryModuleProps {
  onSendToLive: (circuit: QuantumCircuit) => void;
}

export function AlgorithmLibraryModule({ onSendToLive }: AlgorithmLibraryModuleProps) {
  const [algo, setAlgo] = useState<AlgoId>('grover');
  const [djOracle, setDjOracle] = useState<'constant0' | 'constant1' | 'balanced-cx' | 'balanced-both'>('balanced-both');
  const [groverTarget, setGroverTarget] = useState<'00' | '01' | '10' | '11'>('11');
  const [groverIters, setGroverIters] = useState(1);
  const [qftInput, setQftInput] = useState<[number, number, number]>([0, 0, 1]);
  const [teleTheta, setTeleTheta] = useState(1.1);
  const [qpeDenom, setQpeDenom] = useState<2 | 4 | 8>(4);
  const [shots, setShots] = useState<ShotResult | null>(null);

  const circuit = useMemo(() => {
    switch (algo) {
      case 'dj':
        return buildDeutschJozsaCircuit(djOracle);
      case 'grover':
        return buildGrover2QCircuit(groverTarget, groverIters);
      case 'qft':
        return buildQft3Circuit(qftInput);
      case 'teleport':
        return buildTeleportationCircuit(teleTheta);
      case 'qpe':
        return buildQpe3Circuit(qpeDenom);
    }
  }, [algo, djOracle, groverTarget, groverIters, qftInput, teleTheta, qpeDenom]);

  const sim = useMemo(() => simulateCircuit(circuit), [circuit]);

  const meta = {
    dj: {
      title: 'Deutsch–Jozsa Algorithm',
      math: 'f constant ⇒ P(q₀q₁ = 00) = 1;  f balanced ⇒ P(q₀q₁ = 00) = 0',
      summary:
        'Uses phase kickback with an ancilla in |−⟩ and Hadamard interference to distinguish constant from balanced Boolean functions in a single oracle evaluation.',
    },
    grover: {
      title: "Grover's Search Algorithm",
      math: 'G = (2|s⟩⟨s| − I) · O_target  (2Q optimum = 1 iteration)',
      summary:
        'Repeatedly flips the phase of the target basis state and reflects amplitudes about the mean, boosting |target⟩ from 25% to 100% in 1 step on 2 qubits (note: over-iteration oscillates back down!).',
    },
    qft: {
      title: 'Quantum Fourier Transform (3-Qubit)',
      math: 'QFT|x⟩ = (1/√8) ∑ e^(2πixk/8) |k⟩',
      summary:
        'Maps computational basis states into uniform-magnitude Fourier superpositions whose information is encoded entirely in complex relative phases.',
    },
    teleport: {
      title: 'Quantum Teleportation (Deferred Measurement)',
      math: '|ψ⟩₀ ⊗ |Φ⁺⟩₁₂ → Bell basis + coherent CX/CZ → |ψ⟩₂',
      summary:
        'Transfers an unknown pure qubit state RY(θ)|0⟩ from Alice (q0) to Bob (q2) without violating no-cloning. Check Bob’s reduced purity (1.00) and P(|0⟩) = cos²(θ/2).',
    },
    qpe: {
      title: 'Quantum Phase Estimation (2-Bit Readout)',
      math: 'U|u⟩ = e^(2πiφ)|u⟩ ⇒ counting register ≈ binary(4φ)',
      summary:
        'Applies controlled-U and controlled-U² followed by exact inverse 2-qubit QFT to extract eigenphase φ directly into computational basis bits (q0, q1).',
    },
  }[algo];

  return (
    <div className="q-scroll h-full overflow-y-auto p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-mono-sci text-[10px] tracking-[0.18em] text-[#42D6B0] uppercase">
            Module 08 · Executable Canonical Algorithms
          </div>
          <h2 className="mt-0.5 font-display text-xl font-semibold text-[#E7F2F4]">
            Quantum Algorithm Library
          </h2>
        </div>
        <div className="rounded-full border border-amber-400/30 bg-amber-500/8 px-3 py-1 font-mono-sci text-[9px] text-amber-200">
          Classical Simulation · No Quantum Advantage Claimed
        </div>
      </div>

      {/* Algorithm Selector Pills */}
      <div className="q-scroll flex gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'grover', label: "Grover's Search" },
            { id: 'dj', label: 'Deutsch–Jozsa' },
            { id: 'qft', label: 'QFT (3-Qubit)' },
            { id: 'teleport', label: 'Teleportation' },
            { id: 'qpe', label: 'Phase Estimation' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setAlgo(item.id);
              setShots(null);
            }}
            className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
              algo === item.id
                ? 'border-[#42D6B0] bg-[#10232A] text-[#E7F2F4]'
                : 'border-[#213A40] bg-[#0A151B] text-[#91A6AE] hover:text-[#E7F2F4]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Description & Parameter Controls */}
      <div className="q-glass-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#E7F2F4]">{meta.title}</h3>
            <div className="mt-0.5 font-mono-sci text-[10.5px] text-[#52C9E8]">{meta.math}</div>
            <p className="mt-2 max-w-3xl text-xs leading-relaxed text-[#91A6AE]">{meta.summary}</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShots(sampleMeasurements(sim.probabilities, sim.numQubits, 1024))}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#42D6B0] px-3.5 py-2 text-xs font-semibold text-[#04090C] hover:bg-[#5eead4]"
            >
              <Play className="h-3.5 w-3.5" />
              Run 1,024 Shots
            </button>
            <button
              type="button"
              onClick={() => onSendToLive(structuredClone(circuit))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#52C9E8]/45 bg-[#52C9E8]/10 px-3 py-2 text-xs text-[#52C9E8] hover:bg-[#52C9E8]/20"
            >
              Step in Live Lab
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Algorithm-specific controls */}
        <div className="border-t border-[#213A40] pt-3">
          {algo === 'dj' && (
            <div className="flex flex-wrap gap-2">
              {(['constant0', 'constant1', 'balanced-cx', 'balanced-both'] as const).map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => { setDjOracle(o); setShots(null); }}
                  className={`rounded-lg border px-3 py-1 font-mono-sci text-[10px] ${
                    djOracle === o ? 'border-[#42D6B0] bg-[#42D6B0]/15 text-[#42D6B0]' : 'border-[#213A40] bg-[#04090C] text-[#91A6AE]'
                  }`}
                >
                  {o}
                </button>
              ))}
            </div>
          )}
          {algo === 'grover' && (
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-1.5">
                <span className="font-mono-sci text-[10px] text-[#91A6AE]">Target:</span>
                {(['00', '01', '10', '11'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => { setGroverTarget(t); setShots(null); }}
                    className={`rounded-lg border px-2.5 py-1 font-mono-sci text-[10.5px] ${
                      groverTarget === t ? 'border-[#42D6B0] bg-[#42D6B0]/15 text-[#42D6B0]' : 'border-[#213A40] bg-[#04090C] text-[#91A6AE]'
                    }`}
                  >
                    |{t}⟩
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 font-mono-sci text-[10px] text-[#91A6AE]">
                Iterations: <strong className="text-[#42D6B0]">{groverIters}</strong>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={1}
                  value={groverIters}
                  onChange={(e) => { setGroverIters(Number(e.target.value)); setShots(null); }}
                  className="q-range w-28"
                />
              </label>
            </div>
          )}
          {algo === 'qft' && (
            <div className="flex items-center gap-2 font-mono-sci text-[10.5px]">
              <span className="text-[#91A6AE]">Input basis state:</span>
              {([0, 1, 2] as const).map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    const next: [number, number, number] = [...qftInput];
                    next[idx] = next[idx] ? 0 : 1;
                    setQftInput(next);
                    setShots(null);
                  }}
                  className="rounded-lg border border-[#52C9E8]/50 bg-[#52C9E8]/10 px-2.5 py-1 text-[#52C9E8]"
                >
                  q{idx}=|{qftInput[idx]}⟩
                </button>
              ))}
            </div>
          )}
          {algo === 'teleport' && (
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-3 font-mono-sci text-[10.5px] text-[#91A6AE]">
                Payload RY(θ): <span className="text-[#42D6B0]">{teleTheta.toFixed(2)} rad</span>
                <input
                  type="range"
                  min={0}
                  max={Math.PI}
                  step={0.05}
                  value={teleTheta}
                  onChange={(e) => { setTeleTheta(Number(e.target.value)); setShots(null); }}
                  className="q-range w-44"
                />
              </label>
              <span className="font-mono-sci text-[10px] text-[#52C9E8]">
                Expected Bob P(|0⟩)={(Math.cos(teleTheta / 2) ** 2 * 100).toFixed(1)}% · Actual Bob P(|0⟩)={(sim.bloch[2].prob0 * 100).toFixed(1)}% · Purity={sim.bloch[2].purity.toFixed(3)}
              </span>
            </div>
          )}
          {algo === 'qpe' && (
            <div className="flex items-center gap-2 font-mono-sci text-[10.5px]">
              <span className="text-[#91A6AE]">Eigenphase φ =</span>
              {([2, 4, 8] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => { setQpeDenom(d); setShots(null); }}
                  className={`rounded-lg border px-2.5 py-1 ${
                    qpeDenom === d ? 'border-[#42D6B0] bg-[#42D6B0]/15 text-[#42D6B0]' : 'border-[#213A40] bg-[#04090C] text-[#91A6AE]'
                  }`}
                >
                  1/{d}
                </button>
              ))}
              <span className="text-[#91A6AE]">(Note: 1/8 sits halfway between 2-bit grid values |00⟩ and |01⟩)</span>
            </div>
          )}
        </div>
      </div>

      {/* Circuit */}
      <CircuitDiagram circuit={circuit} minColumns={8} />

      {/* Results & Phases */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="q-glass-card rounded-2xl p-4 space-y-3">
          <div className="font-mono-sci text-[9.5px] text-[#42D6B0] uppercase">
            Measurement Probability Distribution
          </div>
          <ProbabilityChart
            numQubits={sim.numQubits}
            theoretical={sim.probabilities}
            sampled={shots?.frequencies ?? null}
          />
        </div>
        <div className="q-glass-card rounded-2xl p-4 space-y-3">
          <div className="font-mono-sci text-[9.5px] text-[#52C9E8] uppercase">
            Complex State Amplitudes (Fourier Phase Visibility)
          </div>
          <div className="q-scroll max-h-64 space-y-1 overflow-y-auto font-mono-sci text-[10px]">
            {sim.finalState.map((amp, i) => {
              const p = sim.probabilities[i];
              if (p < 1e-5) return null;
              return (
                <div key={i} className="flex items-center justify-between rounded-lg bg-[#04090C] px-3 py-1.5">
                  <span className="text-[#42D6B0]">|{i.toString(2).padStart(sim.numQubits, '0')}⟩</span>
                  <span className="text-[#E7F2F4]">{fmtComplex(amp, 3)}</span>
                  <span className="text-[#52C9E8]">{(p * 100).toFixed(1)}%</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
