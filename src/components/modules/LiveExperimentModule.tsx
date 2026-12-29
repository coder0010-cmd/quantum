import { Download, Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { fmtComplex } from '../../quantum/complex';
import {
  sampleMeasurements,
  simulateCircuit,
  type QuantumCircuit,
  type ShotResult,
} from '../../quantum/engine';
import {
  downloadTextFile,
  generateExperimentMarkdownReport,
} from '../../quantum/experimentStore';
import { GATE_META, formatGateLabel, formatGateMatrixRows } from '../../quantum/gates';
import { EXPERIMENT_PRESETS } from '../../quantum/presets';
import { CircuitDiagram } from '../shared/CircuitDiagram';
import { ProbabilityChart } from '../shared/ProbabilityChart';

interface LiveExperimentModuleProps {
  circuit: QuantumCircuit;
  onLoadPreset: (circuit: QuantumCircuit) => void;
  shots: number;
  onChangeShots: (shots: number) => void;
}

export function LiveExperimentModule({
  circuit,
  onLoadPreset,
  shots,
  onChangeShots,
}: LiveExperimentModuleProps) {
  const sim = useMemo(() => simulateCircuit(circuit), [circuit]);
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [shotResult, setShotResult] = useState<ShotResult | null>(null);

  // Clamp stepIndex when circuit changes
  useEffect(() => {
    setStepIndex(0);
    setPlaying(false);
    setShotResult(null);
  }, [circuit.id, circuit.operations.length]);

  const safeStep = Math.min(stepIndex, sim.snapshots.length - 1);
  const snapshot = sim.snapshots[safeStep];
  const isAtEnd = safeStep >= sim.snapshots.length - 1;

  // Synchronized step playback
  useEffect(() => {
    if (!playing) return;
    if (isAtEnd) {
      setPlaying(false);
      setShotResult(sampleMeasurements(sim.probabilities, sim.numQubits, shots));
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((s) => Math.min(sim.snapshots.length - 1, s + 1));
    }, 850);
    return () => window.clearTimeout(timer);
  }, [playing, isAtEnd, safeStep, sim, shots]);

  const handleRun = () => {
    if (isAtEnd) {
      setStepIndex(0);
      setShotResult(null);
    }
    setPlaying(true);
  };

  const handleStep = () => {
    setPlaying(false);
    const next = Math.min(sim.snapshots.length - 1, safeStep + 1);
    setStepIndex(next);
    if (next === sim.snapshots.length - 1) {
      setShotResult(sampleMeasurements(sim.probabilities, sim.numQubits, shots));
    }
  };

  const activeCol = snapshot.operation?.column ?? null;
  const activeMeta = snapshot.operation ? GATE_META[snapshot.operation.gate] : null;
  const activeMatrix = snapshot.operation
    ? formatGateMatrixRows(snapshot.operation.gate, snapshot.operation.angle)
    : null;

  return (
    <div className="q-scroll h-full overflow-y-auto p-4 sm:p-6 space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-mono-sci text-[10px] tracking-[0.18em] text-[#42D6B0] uppercase">
            Module 06 · Synchronized Live Execution
          </div>
          <h2 className="mt-0.5 font-display text-xl font-semibold text-[#E7F2F4]">
            Live Quantum Experiment — {circuit.name}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={playing ? () => setPlaying(false) : handleRun}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#42D6B0] px-4 py-2 text-xs font-semibold text-[#04090C] transition hover:bg-[#5eead4]"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'Pause' : isAtEnd ? 'Re-Run' : 'Run'}
          </button>

          <button
            type="button"
            onClick={handleStep}
            disabled={isAtEnd}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#213A40] bg-[#0A151B] px-3 py-2 text-xs text-[#E7F2F4] hover:border-[#42D6B0] disabled:opacity-35"
          >
            <SkipForward className="h-3.5 w-3.5" />
            Step Forward
          </button>

          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIndex(0);
              setShotResult(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#213A40] bg-[#0A151B] px-3 py-2 text-xs text-[#91A6AE] hover:text-[#E7F2F4]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>

          <select
            aria-label="Measurement shots"
            value={shots}
            onChange={(e) => {
              const n = Number(e.target.value);
              onChangeShots(n);
              if (shotResult) setShotResult(sampleMeasurements(sim.probabilities, sim.numQubits, n));
            }}
            className="rounded-xl border border-[#213A40] bg-[#0A151B] px-3 py-2 font-mono-sci text-[10.5px] text-[#52C9E8]"
          >
            {[100, 256, 512, 1024, 4096].map((n) => (
              <option key={n} value={n}>{n} shots</option>
            ))}
          </select>

          <button
            type="button"
            onClick={() =>
              downloadTextFile(
                `${circuit.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-report.md`,
                generateExperimentMarkdownReport(circuit, sim, shotResult),
                'text/markdown',
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#52C9E8]/40 bg-[#52C9E8]/10 px-3 py-2 text-xs text-[#52C9E8] hover:bg-[#52C9E8]/20"
          >
            <Download className="h-3.5 w-3.5" />
            Report
          </button>
        </div>
      </div>

      {/* 7 Preset Experiments */}
      <div className="q-scroll flex gap-2 overflow-x-auto pb-1">
        {EXPERIMENT_PRESETS.map((preset) => {
          const active = circuit.id === preset.circuit.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onLoadPreset(structuredClone(preset.circuit))}
              className={`shrink-0 rounded-xl border px-3 py-2 text-left transition ${
                active
                  ? 'border-[#42D6B0] bg-[#10232A] text-[#E7F2F4]'
                  : 'border-[#213A40] bg-[#0A151B]/80 text-[#91A6AE] hover:border-[#42D6B0]/45 hover:text-[#E7F2F4]'
              }`}
            >
              <div className="font-mono-sci text-[8.5px] text-[#42D6B0]">{preset.code}</div>
              <div className="mt-0.5 text-xs font-medium">{preset.name}</div>
            </button>
          );
        })}
      </div>

      {/* Execution Stage & Circuit Panel */}
      <div className="q-glass-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-mono-sci text-[10px] text-[#42D6B0]">
            STAGE {safeStep} / {sim.snapshots.length - 1} ·{' '}
            {snapshot.operation
              ? `Applying ${formatGateLabel(snapshot.operation.gate, snapshot.operation.angle)} on q${snapshot.operation.targets.join(', q')}`
              : `Initial Basis State |${circuit.initialBits.slice(0, circuit.numQubits).join('')}⟩`}
          </div>
          <div className="h-1.5 w-40 overflow-hidden rounded-full bg-[#04090C]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#42D6B0] to-[#52C9E8] transition-all duration-300"
              style={{
                width: `${((safeStep) / Math.max(1, sim.snapshots.length - 1)) * 100}%`,
              }}
            />
          </div>
        </div>
        <CircuitDiagram circuit={circuit} activeColumn={activeCol} minColumns={7} />
      </div>

      {/* Synchronized State Vector, Probability Monitor, & Mathematical Inspector */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Probability Monitor & Sampled Outcomes */}
        <div className="q-glass-card rounded-2xl p-4 space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div className="font-mono-sci text-[9.5px] tracking-[0.14em] text-[#42D6B0] uppercase">
              Theoretical Probabilities vs Sampled Outcomes
            </div>
            <button
              type="button"
              onClick={() => setShotResult(sampleMeasurements(snapshot.probabilities, sim.numQubits, shots))}
              className="rounded-lg border border-[#52C9E8]/40 bg-[#52C9E8]/10 px-2.5 py-1 font-mono-sci text-[9.5px] text-[#52C9E8] hover:bg-[#52C9E8]/20"
            >
              Measure Now ({shots})
            </button>
          </div>
          <ProbabilityChart
            numQubits={sim.numQubits}
            theoretical={snapshot.probabilities}
            sampled={shotResult?.frequencies ?? null}
            secondaryLabel={`Sampled (${shotResult?.shots ?? shots} shots)`}
          />
          {shotResult && (
            <div className="rounded-xl border border-[#213A40] bg-[#04090C] p-3 font-mono-sci text-[10px] text-[#91A6AE]">
              Observed counts:{' '}
              {Object.entries(shotResult.counts)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 6)
                .map(([k, v]) => `|${k}⟩: ${v}`)
                .join(' · ')}
            </div>
          )}
        </div>

        {/* Mathematical Inspector */}
        <div className="q-glass-card rounded-2xl p-4 space-y-3">
          <div className="font-mono-sci text-[9.5px] tracking-[0.14em] text-[#52C9E8] uppercase">
            Mathematical Inspector
          </div>
          {activeMeta && activeMatrix ? (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#E7F2F4]">{activeMeta.name}</div>
              <div className="font-mono-sci text-[10px] text-[#42D6B0]">{activeMeta.mathNote}</div>
              <div
                className="grid gap-1 rounded-xl border border-[#213A40] bg-[#04090C] p-2.5 font-mono-sci text-[10px]"
                style={{ gridTemplateColumns: `repeat(${activeMatrix[0].length}, minmax(0, 1fr))` }}
              >
                {activeMatrix.flatMap((row, r) =>
                  row.map((val, c) => (
                    <span key={`${r}-${c}`} className="rounded bg-[#0A151B] py-1 text-center text-[#E7F2F4]">
                      {val}
                    </span>
                  )),
                )}
              </div>
              {snapshot.operation?.note && (
                <p className="text-[11px] leading-relaxed text-[#91A6AE]">{snapshot.operation.note}</p>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#91A6AE]">
              Press <strong>Run</strong> or <strong>Step Forward</strong> to inspect each gate’s unitary matrix and live state evolution.
            </p>
          )}

          <div className="border-t border-[#213A40] pt-3 space-y-1.5">
            <div className="font-mono-sci text-[9px] text-[#91A6AE] uppercase">
              Current State Vector (Norm: {snapshot.norm.toFixed(6)})
            </div>
            <div className="q-scroll max-h-40 space-y-1 overflow-y-auto font-mono-sci text-[10px]">
              {snapshot.state.map((amp, i) => {
                if (snapshot.probabilities[i] < 1e-5) return null;
                return (
                  <div key={i} className="flex justify-between rounded bg-[#04090C] px-2 py-1">
                    <span className="text-[#42D6B0]">
                      |{i.toString(2).padStart(sim.numQubits, '0')}⟩
                    </span>
                    <span className="text-[#E7F2F4]">{fmtComplex(amp, 3)}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-[#213A40] pt-3 space-y-1">
            <div className="font-mono-sci text-[9px] text-[#91A6AE] uppercase">
              Per-Qubit Reduced Purity
            </div>
            <div className="grid grid-cols-2 gap-1.5 font-mono-sci text-[9.5px]">
              {snapshot.bloch.map((b) => (
                <div key={b.qubit} className="rounded-lg border border-[#213A40] bg-[#04090C] px-2 py-1">
                  <span className="text-[#52C9E8]">q{b.qubit}:</span>{' '}
                  <span className="text-[#E7F2F4]">P={b.purity.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
