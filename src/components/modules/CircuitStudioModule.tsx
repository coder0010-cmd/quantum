import {
  AlertTriangle,
  Download,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { fmtComplex, fmtRadians } from '../../quantum/complex';
import {
  MAX_QUBITS,
  simulateCircuit,
  type CircuitOperation,
  type QuantumCircuit,
  type ShotResult,
} from '../../quantum/engine';
import { downloadTextFile } from '../../quantum/experimentStore';
import {
  GATE_META,
  MULTI_GATES,
  SINGLE_GATES,
  formatGateLabel,
  formatGateMatrixRows,
  type GateType,
} from '../../quantum/gates';
import { nextOpId } from '../../quantum/presets';
import { CircuitDiagram } from '../shared/CircuitDiagram';
import { ProbabilityChart } from '../shared/ProbabilityChart';

interface CircuitStudioModuleProps {
  circuit: QuantumCircuit;
  onChangeCircuit: (next: QuantumCircuit) => void;
  shots: number;
  lastShotResult: ShotResult | null;
  onRunShots: () => void;
  onSaveExperiment: (name: string) => void;
  onOpenLiveExperiment: () => void;
}

export function CircuitStudioModule({
  circuit,
  onChangeCircuit,
  shots,
  lastShotResult,
  onRunShots,
  onSaveExperiment,
  onOpenLiveExperiment,
}: CircuitStudioModuleProps) {
  const [selectedGatePalette, setSelectedGatePalette] = useState<GateType>('H');
  const [selectedOpId, setSelectedOpId] = useState<string | null>(null);
  const [saveName, setSaveName] = useState(circuit.name);

  const sim = useMemo(() => simulateCircuit(circuit), [circuit]);
  const selectedOp = useMemo(
    () => circuit.operations.find((o) => o.id === selectedOpId) ?? null,
    [circuit.operations, selectedOpId],
  );

  const placeGate = (gate: GateType, qubit: number, column: number) => {
    const meta = GATE_META[gate];
    if (meta.qubitsRequired > circuit.numQubits) return;

    const existingAtCol = circuit.operations.filter(
      (o) =>
        o.column === column &&
        (o.targets.includes(qubit) || (o.controls ?? []).includes(qubit)),
    );
    const cleanedOps = circuit.operations.filter((o) => !existingAtCol.includes(o));

    let op: CircuitOperation;
    if (gate === 'CNOT' || gate === 'CZ') {
      const target = qubit + 1 < circuit.numQubits ? qubit + 1 : qubit - 1;
      op = {
        id: nextOpId(gate.toLowerCase()),
        gate,
        column,
        controls: [qubit],
        targets: [target],
      };
    } else if (gate === 'SWAP') {
      const other = qubit + 1 < circuit.numQubits ? qubit + 1 : qubit - 1;
      op = {
        id: nextOpId('swap'),
        gate: 'SWAP',
        column,
        targets: [qubit, other],
      };
    } else if (gate === 'TOFFOLI') {
      const avail = Array.from({ length: circuit.numQubits }, (_, i) => i).filter((q) => q !== qubit);
      op = {
        id: nextOpId('ccx'),
        gate: 'TOFFOLI',
        column,
        controls: [qubit, avail[0]],
        targets: [avail[1]],
      };
    } else {
      op = {
        id: nextOpId(gate.toLowerCase()),
        gate,
        column,
        targets: [qubit],
        angle: meta.parameterized ? meta.defaultAngle ?? Math.PI / 2 : undefined,
      };
    }

    onChangeCircuit({
      ...circuit,
      operations: [...cleanedOps, op],
      updatedAt: Date.now(),
    });
    setSelectedOpId(op.id);
  };

  const updateOp = (id: string, patch: Partial<CircuitOperation>) => {
    onChangeCircuit({
      ...circuit,
      operations: circuit.operations.map((o) => (o.id === id ? { ...o, ...patch } : o)),
      updatedAt: Date.now(),
    });
  };

  const removeOp = (id: string) => {
    onChangeCircuit({
      ...circuit,
      operations: circuit.operations.filter((o) => o.id !== id),
      updatedAt: Date.now(),
    });
    if (selectedOpId === id) setSelectedOpId(null);
  };

  const setQubitCount = (nextCount: number) => {
    const clamped = Math.max(1, Math.min(MAX_QUBITS, nextCount));
    const filteredOps = circuit.operations.filter((o) =>
      [...o.targets, ...(o.controls ?? [])].every((q) => q < clamped),
    );
    const nextInit = Array.from({ length: clamped }, (_, i) => circuit.initialBits[i] ?? 0);
    onChangeCircuit({
      ...circuit,
      numQubits: clamped,
      initialBits: nextInit,
      operations: filteredOps,
      updatedAt: Date.now(),
    });
  };

  const activeMeta = selectedOp ? GATE_META[selectedOp.gate] : GATE_META[selectedGatePalette];
  const matrixRows = formatGateMatrixRows(
    selectedOp ? selectedOp.gate : selectedGatePalette,
    selectedOp?.angle,
  );

  return (
    <div className="q-scroll h-full overflow-y-auto p-4 sm:p-6 space-y-5">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-mono-sci text-[10px] tracking-[0.18em] text-[#42D6B0] uppercase">
            Module 03 · Drag &amp; Drop Register Composer
          </div>
          <h2 className="mt-0.5 font-display text-xl font-semibold text-[#E7F2F4]">
            Quantum Circuit Studio
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#213A40] bg-[#0A151B] px-2.5 py-1.5 font-mono-sci text-[10.5px]">
            <span className="text-[#91A6AE]">Qubits:</span>
            <button
              type="button"
              onClick={() => setQubitCount(circuit.numQubits - 1)}
              disabled={circuit.numQubits <= 1}
              aria-label="Remove qubit"
              className="rounded border border-[#213A40] p-0.5 text-[#E7F2F4] hover:border-[#42D6B0] disabled:opacity-35"
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="w-4 text-center text-[#42D6B0]">{circuit.numQubits}</span>
            <button
              type="button"
              onClick={() => setQubitCount(circuit.numQubits + 1)}
              disabled={circuit.numQubits >= MAX_QUBITS}
              aria-label="Add qubit"
              className="rounded border border-[#213A40] p-0.5 text-[#E7F2F4] hover:border-[#42D6B0] disabled:opacity-35"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onRunShots();
              onOpenLiveExperiment();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#42D6B0] px-3.5 py-1.5 text-xs font-semibold text-[#04090C] transition hover:bg-[#5eead4]"
          >
            <Play className="h-3.5 w-3.5" />
            Run Live Experiment
          </button>

          <button
            type="button"
            onClick={() =>
              onChangeCircuit({
                ...circuit,
                operations: [],
                initialBits: Array(circuit.numQubits).fill(0),
                updatedAt: Date.now(),
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#213A40] bg-[#0A151B] px-3 py-1.5 text-xs text-[#91A6AE] hover:border-[#42D6B0]/50 hover:text-[#E7F2F4]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>

          <button
            type="button"
            onClick={() =>
              downloadTextFile(
                `${circuit.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.quantum.json`,
                JSON.stringify(circuit, null, 2),
                'application/json',
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#213A40] bg-[#0A151B] px-3 py-1.5 text-xs text-[#91A6AE] hover:border-[#52C9E8]/50 hover:text-[#E7F2F4]"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
        </div>
      </div>

      {/* Validation Banner */}
      {sim.validationErrors.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/40 bg-amber-500/10 p-3 text-xs text-amber-100">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <div>{sim.validationErrors.join(' ')}</div>
        </div>
      )}

      {/* Gate Palette */}
      <div className="q-glass-card rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono-sci text-[9.5px] tracking-[0.14em] text-[#91A6AE] uppercase">
            Drag onto wire or click a gate then click any grid slot
          </span>
          <span className="font-mono-sci text-[9.5px] text-[#42D6B0]">
            Active Brush: {GATE_META[selectedGatePalette].name}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SINGLE_GATES.map((g) => {
            const meta = GATE_META[g];
            const active = selectedGatePalette === g;
            return (
              <button
                key={g}
                type="button"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/x-quantum-gate', g);
                  setSelectedGatePalette(g);
                }}
                onClick={() => {
                  setSelectedGatePalette(g);
                  setSelectedOpId(null);
                }}
                className={`cursor-grab rounded-xl border px-3 py-2 font-mono-sci text-xs font-semibold transition active:cursor-grabbing ${
                  active
                    ? 'border-[#42D6B0] bg-[#42D6B0]/15 text-[#E7F2F4] ring-1 ring-[#42D6B0]/40'
                    : 'border-[#213A40] bg-[#0A151B] hover:border-[#42D6B0]/45'
                }`}
                style={{ color: active ? '#E7F2F4' : meta.accentHex }}
                title={meta.summary}
              >
                {meta.label}
              </button>
            );
          })}
          <div className="mx-1 h-8 w-px self-center bg-[#213A40]" />
          {MULTI_GATES.map((g) => {
            const meta = GATE_META[g];
            const active = selectedGatePalette === g;
            const disabled = meta.qubitsRequired > circuit.numQubits;
            return (
              <button
                key={g}
                type="button"
                disabled={disabled}
                draggable={!disabled}
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/x-quantum-gate', g);
                  setSelectedGatePalette(g);
                }}
                onClick={() => {
                  setSelectedGatePalette(g);
                  setSelectedOpId(null);
                }}
                className={`rounded-xl border px-3 py-2 font-mono-sci text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-30 ${
                  active
                    ? 'border-[#52C9E8] bg-[#52C9E8]/15 text-[#E7F2F4] ring-1 ring-[#52C9E8]/40'
                    : 'border-[#213A40] bg-[#0A151B] hover:border-[#52C9E8]/50'
                }`}
                style={{ color: active ? '#E7F2F4' : meta.accentHex }}
                title={
                  disabled ? `Requires at least ${meta.qubitsRequired} qubits` : meta.summary
                }
              >
                {meta.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Circuit Wire Grid */}
      <CircuitDiagram
        circuit={circuit}
        editable
        minColumns={9}
        pendingGate={selectedGatePalette}
        selectedOpId={selectedOpId}
        onCellClick={(q, c) => placeGate(selectedGatePalette, q, c)}
        onDropGate={placeGate}
        onSelectOp={(op) => setSelectedOpId(op.id)}
        onRemoveOp={removeOp}
        onToggleInitialBit={(q) => {
          const nextInit = [...circuit.initialBits];
          nextInit[q] = nextInit[q] ? 0 : 1;
          onChangeCircuit({ ...circuit, initialBits: nextInit, updatedAt: Date.now() });
        }}
      />

      {/* Bottom 2-Column Inspector + Live Probabilities */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Gate & Operation Inspector */}
        <div className="q-glass-card rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-mono-sci text-[9.5px] tracking-[0.14em] text-[#42D6B0] uppercase">
                {selectedOp ? 'Selected Operation Inspector' : 'Palette Gate Reference'}
              </div>
              <h3 className="mt-0.5 font-display text-base font-semibold text-[#E7F2F4]">
                {selectedOp ? formatGateLabel(selectedOp.gate, selectedOp.angle) : activeMeta.name}
              </h3>
            </div>
            {selectedOp && (
              <button
                type="button"
                onClick={() => removeOp(selectedOp.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-red-400/30 bg-red-500/10 px-2.5 py-1 text-[10.5px] text-red-200 hover:bg-red-500/20"
              >
                <Trash2 className="h-3 w-3" />
                Delete
              </button>
            )}
          </div>

          <p className="text-xs leading-relaxed text-[#91A6AE]">{activeMeta.summary}</p>
          <div className="rounded-xl border border-[#213A40] bg-[#04090C] p-3 font-mono-sci text-[10.5px] text-[#52C9E8]">
            <div>{activeMeta.mathNote}</div>
            <div className="mt-2 grid gap-1 text-[#E7F2F4]" style={{ gridTemplateColumns: `repeat(${matrixRows[0].length}, minmax(0, 1fr))` }}>
              {matrixRows.flatMap((row, rIdx) =>
                row.map((val, cIdx) => (
                  <span
                    key={`${rIdx}-${cIdx}`}
                    className="rounded border border-[#213A40]/60 bg-[#0A151B] px-1.5 py-1 text-center text-[10px]"
                  >
                    {val}
                  </span>
                )),
              )}
            </div>
          </div>

          {selectedOp && activeMeta.parameterized && (
            <div className="space-y-1.5">
              <div className="flex justify-between font-mono-sci text-[10px]">
                <span className="text-[#91A6AE]">Rotation Angle θ</span>
                <span className="text-[#42D6B0]">{fmtRadians(selectedOp.angle ?? Math.PI / 2)}</span>
              </div>
              <input
                type="range"
                min={-Math.PI}
                max={Math.PI}
                step={Math.PI / 24}
                value={selectedOp.angle ?? Math.PI / 2}
                onChange={(e) => updateOp(selectedOp.id, { angle: Number(e.target.value) })}
                className="q-range w-full"
              />
            </div>
          )}

          {selectedOp && activeMeta.qubitsRequired >= 2 && (
            <div className="grid grid-cols-2 gap-2 text-xs">
              {selectedOp.controls?.map((cq, idx) => (
                <label key={`c-${idx}`} className="space-y-1">
                  <span className="font-mono-sci text-[9.5px] text-[#91A6AE] uppercase">
                    Control {idx + 1}
                  </span>
                  <select
                    value={cq}
                    onChange={(e) => {
                      const nextC = [...(selectedOp.controls ?? [])];
                      nextC[idx] = Number(e.target.value);
                      updateOp(selectedOp.id, { controls: nextC });
                    }}
                    className="w-full rounded-lg border border-[#213A40] bg-[#0A151B] px-2.5 py-1.5 text-xs text-[#E7F2F4]"
                  >
                    {Array.from({ length: circuit.numQubits }, (_, q) => (
                      <option key={q} value={q}>q{q}</option>
                    ))}
                  </select>
                </label>
              ))}
              {selectedOp.targets.map((tq, idx) => (
                <label key={`t-${idx}`} className="space-y-1">
                  <span className="font-mono-sci text-[9.5px] text-[#91A6AE] uppercase">
                    Target {selectedOp.targets.length > 1 ? idx + 1 : ''}
                  </span>
                  <select
                    value={tq}
                    onChange={(e) => {
                      const nextT = [...selectedOp.targets];
                      nextT[idx] = Number(e.target.value);
                      updateOp(selectedOp.id, { targets: nextT });
                    }}
                    className="w-full rounded-lg border border-[#213A40] bg-[#0A151B] px-2.5 py-1.5 text-xs text-[#E7F2F4]"
                  >
                    {Array.from({ length: circuit.numQubits }, (_, q) => (
                      <option key={q} value={q}>q{q}</option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          )}

          {/* Save to Persistent Storage */}
          <div className="flex gap-2 border-t border-[#213A40] pt-3">
            <input
              type="text"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              placeholder="Experiment name…"
              className="flex-1 rounded-xl border border-[#213A40] bg-[#04090C] px-3 py-1.5 text-xs text-[#E7F2F4] outline-none focus:border-[#42D6B0]"
            />
            <button
              type="button"
              onClick={() => onSaveExperiment(saveName.trim() || circuit.name)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#42D6B0]/50 bg-[#42D6B0]/12 px-3 py-1.5 text-xs font-medium text-[#42D6B0] hover:bg-[#42D6B0]/20"
            >
              <Save className="h-3.5 w-3.5" />
              Save
            </button>
          </div>
        </div>

        {/* Real-Time Engine Output */}
        <div className="q-glass-card rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-mono-sci text-[9.5px] tracking-[0.14em] text-[#52C9E8] uppercase">
                Live State-Vector Engine Output
              </div>
              <div className="mt-0.5 font-mono-sci text-[10.5px] text-[#91A6AE]">
                Norm: {sim.norm.toFixed(6)} · Ops: {sim.sortedOps.length} · Shots: {shots}
              </div>
            </div>
            <button
              type="button"
              onClick={onRunShots}
              className="rounded-xl border border-[#52C9E8]/45 bg-[#52C9E8]/12 px-3 py-1.5 font-mono-sci text-[10px] text-[#52C9E8] hover:bg-[#52C9E8]/20"
            >
              Sample {shots} Shots
            </button>
          </div>

          <ProbabilityChart
            numQubits={sim.numQubits}
            theoretical={sim.probabilities}
            sampled={lastShotResult?.frequencies ?? null}
          />

          <div className="rounded-xl border border-[#213A40] bg-[#04090C] p-2.5 font-mono-sci text-[10px] text-[#E7F2F4]">
            <span className="text-[#91A6AE]">|ψ⟩ = </span>
            {sim.finalState
              .map((amp, i) => ({ amp, i, p: sim.probabilities[i] }))
              .filter((x) => x.p > 1e-4)
              .slice(0, 8)
              .map((x, k) => (
                <span key={x.i} className="mr-2 inline-block">
                  {k > 0 ? '+ ' : ''}({fmtComplex(x.amp, 2)})|{x.i.toString(2).padStart(sim.numQubits, '0')}⟩
                </span>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
