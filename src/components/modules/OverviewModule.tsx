import {
  Activity,
  ArrowRight,
  BookOpen,
  Copy,
  Cpu,
  FlaskConical,
  GitBranch,
  Play,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { PROCESSOR_COMPONENTS } from '../../data/processorData';
import type { QuantumCircuit } from '../../quantum/engine';
import type { SavedExperiment } from '../../quantum/experimentStore';
import { QuantumProcessor3D, type ProcessorPartId } from '../three/QuantumProcessor3D';

export type QuantumModuleId =
  | 'overview'
  | 'processor'
  | 'circuit'
  | 'qubit'
  | 'engine'
  | 'live'
  | 'entanglement'
  | 'algorithms'
  | 'noise'
  | 'archive';

interface OverviewModuleProps {
  circuit: QuantumCircuit;
  savedExperiments: SavedExperiment[];
  onNavigate: (mod: QuantumModuleId) => void;
  onLoadSaved: (exp: SavedExperiment) => void;
  onRenameSaved: (id: string, name: string) => void;
  onDuplicateSaved: (id: string) => void;
  onDeleteSaved: (id: string) => void;
}

const DEFAULT_LAYERS: Record<ProcessorPartId, boolean> = {
  shield: true,
  flanges: true,
  coax: true,
  attenuators: true,
  'qpu-die': true,
  resonators: true,
  readout: true,
};

export function OverviewModule({
  circuit,
  savedExperiments,
  onNavigate,
  onLoadSaved,
  onRenameSaved,
  onDuplicateSaved,
  onDeleteSaved,
}: OverviewModuleProps) {
  const [selectedPart, setSelectedPart] = useState<ProcessorPartId | null>('qpu-die');
  const activeSpec =
    PROCESSOR_COMPONENTS.find((c) => c.id === selectedPart) ?? PROCESSOR_COMPONENTS[4];

  return (
    <div className="q-scroll h-full overflow-y-auto p-4 sm:p-6 space-y-5">
      {/* Top Hero Metrics Strip */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="q-glass flex flex-col justify-between rounded-2xl p-5 lg:col-span-5">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#42D6B0]/35 bg-[#42D6B0]/10 px-3 py-1 font-mono-sci text-[9.5px] tracking-[0.14em] text-[#42D6B0] uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[#42D6B0]" />
              Local State-Vector Engine Active
            </div>
            <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-[#E7F2F4] sm:text-3xl">
              Quantum Computing &amp; Research Laboratory
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#91A6AE]">
              Construct real quantum circuits, inspect exact reduced density matrices on the Bloch
              sphere, run synchronized live experiments, compare ideal vs Kraus-channel noisy
              simulations, and study quantum error correction — running 100% locally in your
              browser.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2">
            <Metric label="Configured Qubits" value={`${circuit.numQubits}`} accent="#42D6B0" />
            <Metric label="State Dim (2ⁿ)" value={`${1 << circuit.numQubits}`} accent="#52C9E8" />
            <Metric label="Circuit Gates" value={`${circuit.operations.length}`} accent="#E7F2F4" />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('live')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#42D6B0] px-4 py-2 text-xs font-semibold text-[#04090C] transition hover:bg-[#5eead4]"
            >
              <Play className="h-3.5 w-3.5" />
              Launch Live Experiment
            </button>
            <button
              type="button"
              onClick={() => onNavigate('circuit')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#213A40] bg-[#0A151B] px-3.5 py-2 text-xs text-[#E7F2F4] hover:border-[#42D6B0]/60"
            >
              Open Circuit Studio
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Interactive 3D Quantum Processor Centerpiece */}
        <div className="q-glass relative flex h-[360px] flex-col overflow-hidden rounded-2xl lg:col-span-7 lg:h-[380px]">
          <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-2">
            <span className="rounded-full border border-[#213A40] bg-[#04090C]/85 px-3 py-1 font-mono-sci text-[9.5px] tracking-[0.12em] text-[#E7F2F4] backdrop-blur-md">
              {activeSpec.code} · {activeSpec.name}
            </span>
          </div>
          <div className="flex-1">
            <QuantumProcessor3D
              selectedPart={selectedPart}
              onSelectPart={setSelectedPart}
              visibleLayers={DEFAULT_LAYERS}
              showAnnotations={false}
              compact
            />
          </div>
          <div className="flex items-center justify-between border-t border-[#213A40] bg-[#04090C]/80 px-4 py-2 text-[11px] text-[#91A6AE]">
            <span className="truncate">{activeSpec.physicsRole}</span>
            <button
              type="button"
              onClick={() => onNavigate('processor')}
              className="ml-3 shrink-0 font-mono-sci text-[10px] text-[#42D6B0] hover:underline"
            >
              Inspect Stack →
            </button>
          </div>
        </div>
      </div>

      {/* Quick Module Access Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[
          {
            id: 'processor' as QuantumModuleId,
            icon: Cpu,
            title: 'Processor Lab',
            desc: 'Toggle dilution stages, coax wiring, attenuators, Josephson lattice & readout bus.',
            accent: '#42D6B0',
          },
          {
            id: 'entanglement' as QuantumModuleId,
            icon: Sparkles,
            title: 'Entanglement Lab',
            desc: 'Generate all 4 Bell states; inspect exact concurrence C, entropy S(ρ) & correlations.',
            accent: '#52C9E8',
          },
          {
            id: 'algorithms' as QuantumModuleId,
            icon: GitBranch,
            title: 'Algorithm Library',
            desc: 'Run Deutsch–Jozsa, Grover, QFT, Quantum Teleportation & QPE step-by-step.',
            accent: '#42D6B0',
          },
          {
            id: 'noise' as QuantumModuleId,
            icon: ShieldAlert,
            title: 'Noise & Error Correction',
            desc: 'Compare Ideal vs Monte Carlo Kraus noise & explore 3-qubit syndrome recovery.',
            accent: '#F59E0B',
          },
          {
            id: 'engine' as QuantumModuleId,
            icon: Activity,
            title: 'Simulation Engine',
            desc: 'Execute 10 live mathematical proof checks verifying gates, phases & norms.',
            accent: '#52C9E8',
          },
          {
            id: 'archive' as QuantumModuleId,
            icon: BookOpen,
            title: 'Research Archive',
            desc: '10 curated reference topics with equations and peer-reviewed citations.',
            accent: '#42D6B0',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigate(card.id)}
              className="q-glass-card group flex items-start gap-3 rounded-2xl p-4 text-left transition hover:border-[#42D6B0]/55"
            >
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#213A40] bg-[#04090C]"
                style={{ color: card.accent }}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-display text-sm font-semibold text-[#E7F2F4]">
                  {card.title}
                  <ArrowRight className="h-3.5 w-3.5 text-[#91A6AE] transition group-hover:translate-x-0.5 group-hover:text-[#42D6B0]" />
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#91A6AE]">{card.desc}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Persistent Saved Experiments */}
      <div className="q-glass-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-[#42D6B0]" />
            <span className="font-mono-sci text-[10px] font-semibold tracking-[0.16em] text-[#E7F2F4] uppercase">
              Saved Laboratory Experiments ({savedExperiments.length})
            </span>
          </div>
          <span className="font-mono-sci text-[9.5px] text-[#91A6AE]">
            Persisted in localStorage
          </span>
        </div>

        {savedExperiments.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#213A40] py-6 text-center text-xs text-[#91A6AE]">
            No custom experiments saved yet. Compose a circuit in <strong>Circuit Studio</strong> and click <strong>Save</strong>.
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {savedExperiments.map((exp) => (
              <div
                key={exp.id}
                className="flex flex-col justify-between rounded-xl border border-[#213A40] bg-[#04090C]/90 p-3 space-y-2"
              >
                <div>
                  <div className="truncate text-xs font-semibold text-[#E7F2F4]">{exp.name}</div>
                  <div className="mt-0.5 font-mono-sci text-[9.5px] text-[#91A6AE]">
                    {exp.circuit.numQubits}Q · {exp.circuit.operations.length} gates ·{' '}
                    {new Date(exp.updatedAt).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => onLoadSaved(exp)}
                    className="rounded-lg border border-[#42D6B0]/45 bg-[#42D6B0]/10 px-2.5 py-1 font-mono-sci text-[9.5px] text-[#42D6B0] hover:bg-[#42D6B0]/20"
                  >
                    Load
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = window.prompt('Rename experiment:', exp.name);
                      if (next && next.trim()) onRenameSaved(exp.id, next.trim());
                    }}
                    className="rounded-lg border border-[#213A40] px-2 py-1 font-mono-sci text-[9.5px] text-[#91A6AE] hover:text-[#E7F2F4]"
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateSaved(exp.id)}
                    aria-label="Duplicate experiment"
                    className="rounded-lg border border-[#213A40] p-1 text-[#91A6AE] hover:text-[#52C9E8]"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSaved(exp.id)}
                    aria-label="Delete experiment"
                    className="rounded-lg border border-[#213A40] p-1 text-[#91A6AE] hover:text-red-300"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Honest Scope Banner */}
      <div className="rounded-xl border border-[#213A40] bg-[#0A151B]/80 px-4 py-3 text-[11px] leading-relaxed text-[#91A6AE]">
        <strong className="text-[#E7F2F4]">Scientific Disclosure:</strong> PROJECT QUANTUM executes
        an exact classical TypeScript state-vector simulator inside your browser. It is not
        connected to physical quantum hardware, does not report real telemetry, and makes no claim
        of quantum supremacy or quantum advantage.
      </div>
    </div>
  );
}

function Metric({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="rounded-xl border border-[#213A40] bg-[#04090C]/90 p-2.5">
      <div className="font-mono-sci text-[8.5px] tracking-[0.08em] text-[#91A6AE] uppercase">
        {label}
      </div>
      <div className="mt-1 font-display text-lg font-bold" style={{ color: accent }}>
        {value}
      </div>
    </div>
  );
}
