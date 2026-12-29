import { CheckCircle2, Play, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { simulateCircuit, type QuantumCircuit } from '../../quantum/engine';
import {
  DEFAULT_NOISE_CONFIG,
  simulateNoisyCircuit,
  type NoiseConfig,
  type NoisySimulationResult,
} from '../../quantum/noise';
import { CircuitDiagram } from '../shared/CircuitDiagram';
import { ProbabilityChart } from '../shared/ProbabilityChart';

export function NoiseAndQecModule({ circuit }: { circuit: QuantumCircuit }) {
  const [tab, setTab] = useState<'noise' | 'qec'>('noise');
  const [noise, setNoise] = useState<NoiseConfig>(DEFAULT_NOISE_CONFIG);
  const [noisyResult, setNoisyResult] = useState<NoisySimulationResult | null>(null);

  // QEC 3-qubit repetition code state
  const [qecCode, setQecCode] = useState<'bit-flip' | 'phase-flip'>('bit-flip');
  const [errorQubit, setErrorQubit] = useState<number | null>(1);
  const [applyRecovery, setApplyRecovery] = useState(true);
  const [logicalInit, setLogicalInit] = useState<0 | 1>(1);

  const ideal = useMemo(() => simulateCircuit(circuit), [circuit]);

  const runNoise = () => {
    setNoisyResult(simulateNoisyCircuit(circuit, ideal.probabilities, noise, 1024));
  };

  // Build real 5-qubit state-vector circuit: data (q0, q1, q2) + ancilla syndrome qubits (q3, q4)
  const qecCircuit = useMemo<QuantumCircuit>(() => {
    const ops: QuantumCircuit['operations'] = [];
    let col = 0;
    if (logicalInit === 1) ops.push({ id: 'qec-init', gate: 'X', column: col++, targets: [0] });
    // Encode
    ops.push({ id: 'qec-enc1', gate: 'CNOT', column: col++, controls: [0], targets: [1] });
    ops.push({ id: 'qec-enc2', gate: 'CNOT', column: col++, controls: [0], targets: [2] });
    if (qecCode === 'phase-flip') {
      ops.push({ id: 'qec-h0', gate: 'H', column: col, targets: [0] });
      ops.push({ id: 'qec-h1', gate: 'H', column: col, targets: [1] });
      ops.push({ id: 'qec-h2', gate: 'H', column: col, targets: [2] });
      col++;
    }
    // Inject single physical error
    if (errorQubit !== null) {
      ops.push({
        id: 'qec-err',
        gate: qecCode === 'bit-flip' ? 'X' : 'Z',
        column: col++,
        targets: [errorQubit],
        note: `Injected ${qecCode === 'bit-flip' ? 'X' : 'Z'} error on q${errorQubit}`,
      });
    }
    if (qecCode === 'phase-flip') {
      ops.push({ id: 'qec-dh0', gate: 'H', column: col, targets: [0] });
      ops.push({ id: 'qec-dh1', gate: 'H', column: col, targets: [1] });
      ops.push({ id: 'qec-dh2', gate: 'H', column: col, targets: [2] });
      col++;
    }
    // Parity syndrome extraction onto q3 (q0⊕q1) and q4 (q1⊕q2)
    ops.push({ id: 's1a', gate: 'CNOT', column: col++, controls: [0], targets: [3] });
    ops.push({ id: 's1b', gate: 'CNOT', column: col++, controls: [1], targets: [3] });
    ops.push({ id: 's2a', gate: 'CNOT', column: col++, controls: [1], targets: [4] });
    ops.push({ id: 's2b', gate: 'CNOT', column: col++, controls: [2], targets: [4] });

    // Coherent recovery conditioned on syndrome bits (q3, q4)
    if (applyRecovery) {
      // Syndrome 10 => error on q0
      ops.push({ id: 'rx0a', gate: 'X', column: col, targets: [4] });
      col++;
      ops.push({ id: 'rec0', gate: 'TOFFOLI', column: col++, controls: [3, 4], targets: [0] });
      ops.push({ id: 'rx0b', gate: 'X', column: col++, targets: [4] });
      // Syndrome 11 => error on q1
      ops.push({ id: 'rec1', gate: 'TOFFOLI', column: col++, controls: [3, 4], targets: [1] });
      // Syndrome 01 => error on q2
      ops.push({ id: 'rx2a', gate: 'X', column: col++, targets: [3] });
      ops.push({ id: 'rec2', gate: 'TOFFOLI', column: col++, controls: [3, 4], targets: [2] });
      ops.push({ id: 'rx2b', gate: 'X', column: col++, targets: [3] });
    }

    return {
      id: `qec-${qecCode}-${errorQubit ?? 'none'}-${applyRecovery}`,
      name: `3Q ${qecCode === 'bit-flip' ? 'Bit-Flip' : 'Phase-Flip'} Code (+2 Syndrome Ancillas)`,
      description: '5-qubit simulation demonstrating encoding, error injection, parity syndrome extraction, and coherent recovery.',
      numQubits: 5,
      initialBits: [0, 0, 0, 0, 0],
      updatedAt: 0,
      operations: ops,
    };
  }, [qecCode, errorQubit, applyRecovery, logicalInit]);

  const qecSim = useMemo(() => simulateCircuit(qecCircuit), [qecCircuit]);
  // Check logical match on data qubits q0, q1, q2
  const targetPrefix = logicalInit === 1 ? '111' : '000';
  const recoveredProb = qecSim.probabilities.reduce((acc, p, i) => {
    const bits = i.toString(2).padStart(5, '0');
    return bits.startsWith(targetPrefix) ? acc + p : acc;
  }, 0);
  const syndromeMap = [
    { label: '00 (No error)', match: '00' },
    { label: '10 (Error on q0)', match: '10' },
    { label: '11 (Error on q1)', match: '11' },
    { label: '01 (Error on q2)', match: '01' },
  ];
  const measuredSyndrome =
    syndromeMap.find((s) =>
      qecSim.probabilities.some((p, i) => p > 0.5 && i.toString(2).padStart(5, '0').endsWith(s.match)),
    )?.label ?? '—';

  return (
    <div className="q-scroll h-full overflow-y-auto p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-mono-sci text-[10px] tracking-[0.18em] text-[#42D6B0] uppercase">
            Module 09 · Decoherence &amp; Fault Tolerance
          </div>
          <h2 className="mt-0.5 font-display text-xl font-semibold text-[#E7F2F4]">
            Quantum Noise Lab &amp; Error Correction Explorer
          </h2>
        </div>

        <div className="flex rounded-xl border border-[#213A40] bg-[#0A151B] p-1">
          <button
            type="button"
            onClick={() => setTab('noise')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              tab === 'noise' ? 'bg-[#10232A] text-[#42D6B0]' : 'text-[#91A6AE]'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Noise Lab
          </button>
          <button
            type="button"
            onClick={() => setTab('qec')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              tab === 'qec' ? 'bg-[#10232A] text-[#42D6B0]' : 'text-[#91A6AE]'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Error Correction
          </button>
        </div>
      </div>

      {tab === 'noise' ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-400/25 bg-amber-500/8 p-3 text-xs text-amber-100/90">
            <strong>Model Scope Disclosure:</strong> Runs a genuine 1,024-trajectory Monte Carlo
            Kraus simulation (bit-flip X, phase-flip Z, depolarizing X/Y/Z, amplitude damping T₁,
            and readout error) on the active circuit (<strong>{circuit.name}</strong>). Simplified
            i.i.d. noise does not capture correlated crosstalk or non-Markovian 1/f noise in
            physical hardware.
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            <div className="q-glass-card rounded-2xl p-4 space-y-3 lg:col-span-5">
              <div className="font-mono-sci text-[9.5px] text-[#42D6B0] uppercase">
                Noise Channel Parameters
              </div>
              {(
                [
                  { key: 'bitFlipProb', label: 'Bit-Flip (X)', max: 0.35 },
                  { key: 'phaseFlipProb', label: 'Phase-Flip (Z)', max: 0.35 },
                  { key: 'depolarizingProb', label: 'Depolarizing', max: 0.35 },
                  { key: 'amplitudeDampingGamma', label: 'T₁ Decoherence (γ)', max: 0.5 },
                  { key: 'readoutErrorProb', label: 'Readout Error', max: 0.3 },
                ] as const
              ).map((item) => (
                <label key={item.key} className="block space-y-1">
                  <div className="flex justify-between font-mono-sci text-[10px]">
                    <span className="text-[#91A6AE]">{item.label}</span>
                    <span className="text-[#52C9E8]">{(noise[item.key] * 100).toFixed(1)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={item.max}
                    step={0.01}
                    value={noise[item.key]}
                    onChange={(e) => setNoise((p) => ({ ...p, [item.key]: Number(e.target.value) }))}
                    className="q-range w-full"
                  />
                </label>
              ))}
              <button
                type="button"
                onClick={runNoise}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#42D6B0] py-2 text-xs font-semibold text-[#04090C] hover:bg-[#5eead4]"
              >
                <Play className="h-3.5 w-3.5" />
                Run 1,024 Noisy Trajectories
              </button>
            </div>

            <div className="q-glass-card rounded-2xl p-4 space-y-3 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono-sci text-[9.5px] text-[#52C9E8] uppercase">
                  Ideal State-Vector vs Noisy Simulation
                </div>
                {noisyResult && (
                  <div className="font-mono-sci text-[9.5px] text-[#91A6AE]">
                    TVD: <span className="text-[#F59E0B]">{noisyResult.totalVariationDistance.toFixed(3)}</span> ·{' '}
                    Fidelity: <span className="text-[#42D6B0]">{noisyResult.classicalFidelity.toFixed(3)}</span> ·{' '}
                    Errors: <span className="text-[#E7F2F4]">{noisyResult.appliedErrorsCount}</span>
                  </div>
                )}
              </div>
              <ProbabilityChart
                numQubits={ideal.numQubits}
                theoretical={ideal.probabilities}
                noisy={noisyResult?.noisyProbabilities ?? null}
              />
              {!noisyResult && (
                <div className="rounded-xl border border-dashed border-[#213A40] py-5 text-center text-xs text-[#91A6AE]">
                  Click <strong>Run 1,024 Noisy Trajectories</strong> to execute real Monte Carlo Kraus noise on the current circuit.
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="q-glass-card grid gap-4 rounded-2xl p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <div className="font-mono-sci text-[9.5px] text-[#91A6AE] uppercase">Code Type</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['bit-flip', 'phase-flip'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setQecCode(c)}
                    className={`rounded-lg border py-1.5 font-mono-sci text-[10px] capitalize ${
                      qecCode === c ? 'border-[#42D6B0] bg-[#42D6B0]/15 text-[#42D6B0]' : 'border-[#213A40] bg-[#04090C] text-[#91A6AE]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="font-mono-sci text-[9.5px] text-[#91A6AE] uppercase">Logical Input</div>
              <div className="grid grid-cols-2 gap-1.5">
                {([0, 1] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setLogicalInit(b)}
                    className={`rounded-lg border py-1.5 font-mono-sci text-[10.5px] ${
                      logicalInit === b ? 'border-[#52C9E8] bg-[#52C9E8]/15 text-[#52C9E8]' : 'border-[#213A40] bg-[#04090C] text-[#91A6AE]'
                    }`}
                  >
                    |{b}_L⟩
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="font-mono-sci text-[9.5px] text-[#91A6AE] uppercase">
                Inject {qecCode === 'bit-flip' ? 'X' : 'Z'} Error
              </div>
              <div className="grid grid-cols-4 gap-1">
                {([null, 0, 1, 2] as const).map((q) => (
                  <button
                    key={String(q)}
                    type="button"
                    onClick={() => setErrorQubit(q)}
                    className={`rounded-lg border py-1.5 font-mono-sci text-[10px] ${
                      errorQubit === q ? 'border-amber-400 bg-amber-500/15 text-amber-200' : 'border-[#213A40] bg-[#04090C] text-[#91A6AE]'
                    }`}
                  >
                    {q === null ? 'None' : `q${q}`}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="font-mono-sci text-[9.5px] text-[#91A6AE] uppercase">Recovery Stage</div>
              <button
                type="button"
                onClick={() => setApplyRecovery((v) => !v)}
                className={`w-full rounded-lg border py-1.5 font-mono-sci text-[10.5px] transition ${
                  applyRecovery
                    ? 'border-[#42D6B0] bg-[#42D6B0]/15 text-[#42D6B0]'
                    : 'border-[#213A40] bg-[#04090C] text-[#91A6AE]'
                }`}
              >
                {applyRecovery ? 'Correction ENABLED' : 'Correction DISABLED'}
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="q-glass-card rounded-2xl p-4">
              <div className="font-mono-sci text-[9px] text-[#91A6AE] uppercase">Extracted Syndrome (q3, q4)</div>
              <div className="mt-1 font-display text-lg font-bold text-[#52C9E8]">{measuredSyndrome}</div>
            </div>
            <div className="q-glass-card rounded-2xl p-4 flex items-center justify-between">
              <div>
                <div className="font-mono-sci text-[9px] text-[#91A6AE] uppercase">Decoded Logical Fidelity</div>
                <div className={`mt-1 font-display text-lg font-bold ${recoveredProb > 0.99 ? 'text-[#42D6B0]' : 'text-amber-300'}`}>
                  {(recoveredProb * 100).toFixed(1)}% match |{targetPrefix}⟩
                </div>
              </div>
              {recoveredProb > 0.99 && <CheckCircle2 className="h-6 w-6 text-[#42D6B0]" />}
            </div>
          </div>

          <CircuitDiagram circuit={qecCircuit} minColumns={10} />

          <div className="rounded-xl border border-[#213A40] bg-[#0A151B]/80 p-3 text-[11px] leading-relaxed text-[#91A6AE]">
            <strong className="text-[#E7F2F4]">Educational Limitation:</strong> A 3-qubit repetition
            code protects against a single bit-flip (X) <em>or</em> a single phase-flip (Z) error
            separately — not both simultaneously and not against noisy syndrome extraction. Full
            single-qubit arbitrary error protection requires at least 5 physical qubits (or Steane
            [[7,1,3]], Shor 9-qubit, or surface codes).
          </div>
        </div>
      )}
    </div>
  );
}
