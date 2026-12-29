import {
  Activity,
  Atom,
  BookOpen,
  Cpu,
  GitBranch,
  LayoutGrid,
  Menu,
  Play,
  ShieldAlert,
  Sparkles,
  Workflow,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AxiomCompanion } from './components/AxiomCompanion';
import { AlgorithmLibraryModule } from './components/modules/AlgorithmLibraryModule';
import { CircuitStudioModule } from './components/modules/CircuitStudioModule';
import { EntanglementLabModule } from './components/modules/EntanglementLabModule';
import { LiveExperimentModule } from './components/modules/LiveExperimentModule';
import { NoiseAndQecModule } from './components/modules/NoiseAndQecModule';
import { OverviewModule, type QuantumModuleId } from './components/modules/OverviewModule';
import { ProcessorLabModule } from './components/modules/ProcessorLabModule';
import { QubitExplorerModule } from './components/modules/QubitExplorerModule';
import { ResearchArchiveModule } from './components/modules/ResearchArchiveModule';
import { SimulationEngineModule } from './components/modules/SimulationEngineModule';
import {
  sampleMeasurements,
  simulateCircuit,
  type QuantumCircuit,
  type ShotResult,
} from './quantum/engine';
import {
  loadSavedExperiments,
  persistSavedExperiments,
  type SavedExperiment,
} from './quantum/experimentStore';
import { EXPERIMENT_PRESETS } from './quantum/presets';

const NAV_ITEMS: Array<{
  id: QuantumModuleId;
  num: string;
  label: string;
  icon: typeof LayoutGrid;
}> = [
  { id: 'overview', num: '01', label: 'Overview', icon: LayoutGrid },
  { id: 'processor', num: '02', label: 'Processor Lab', icon: Cpu },
  { id: 'circuit', num: '03', label: 'Circuit Studio', icon: Workflow },
  { id: 'qubit', num: '04', label: 'Qubit Explorer', icon: Atom },
  { id: 'engine', num: '05', label: 'Simulation Engine', icon: Activity },
  { id: 'live', num: '06', label: 'Live Experiment', icon: Play },
  { id: 'entanglement', num: '07', label: 'Entanglement Lab', icon: Sparkles },
  { id: 'algorithms', num: '08', label: 'Algorithm Library', icon: GitBranch },
  { id: 'noise', num: '09', label: 'Noise & QEC Lab', icon: ShieldAlert },
  { id: 'archive', num: '10', label: 'Research Archive', icon: BookOpen },
];

export function App() {
  const [activeModule, setActiveModule] = useState<QuantumModuleId>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Shared active circuit connecting Circuit Studio -> Simulation Engine -> Live Experiment -> Noise Lab
  const [circuit, setCircuit] = useState<QuantumCircuit>(() =>
    structuredClone(EXPERIMENT_PRESETS[2].circuit), // Start on Bell State |Φ⁺⟩ so everything immediately shines
  );
  const [shots, setShots] = useState(1024);
  const [lastShotResult, setLastShotResult] = useState<ShotResult | null>(null);
  const [savedExperiments, setSavedExperiments] = useState<SavedExperiment[]>(() =>
    loadSavedExperiments(),
  );

  useEffect(() => {
    persistSavedExperiments(savedExperiments);
  }, [savedExperiments]);

  // Clear stale shot sample whenever circuit structure changes
  const handleChangeCircuit = useCallback((next: QuantumCircuit) => {
    setCircuit(next);
    setLastShotResult(null);
  }, []);

  const currentSim = useMemo(() => simulateCircuit(circuit), [circuit]);

  const handleRunShots = useCallback(() => {
    setLastShotResult(sampleMeasurements(currentSim.probabilities, currentSim.numQubits, shots));
  }, [currentSim, shots]);

  const handleSaveExperiment = useCallback(
    (name: string) => {
      const now = Date.now();
      const entry: SavedExperiment = {
        id: `exp-${now.toString(36)}`,
        name,
        createdAt: now,
        updatedAt: now,
        circuit: structuredClone({ ...circuit, name, updatedAt: now }),
        lastShots: shots,
      };
      setSavedExperiments((prev) => [entry, ...prev]);
    },
    [circuit, shots],
  );

  const handleRenameSaved = useCallback((id: string, name: string) => {
    setSavedExperiments((prev) =>
      prev.map((e) =>
        e.id === id ? { ...e, name, updatedAt: Date.now(), circuit: { ...e.circuit, name } } : e,
      ),
    );
  }, []);

  const handleDuplicateSaved = useCallback((id: string) => {
    setSavedExperiments((prev) => {
      const src = prev.find((e) => e.id === id);
      if (!src) return prev;
      const now = Date.now();
      const copy: SavedExperiment = {
        ...structuredClone(src),
        id: `exp-${now.toString(36)}`,
        name: `${src.name} (Copy)`,
        createdAt: now,
        updatedAt: now,
      };
      return [copy, ...prev];
    });
  }, []);

  const handleDeleteSaved = useCallback((id: string) => {
    setSavedExperiments((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const navigate = (mod: QuantumModuleId) => {
    setActiveModule(mod);
    setMobileNavOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[#213A40] px-4 py-3.5">
        <div>
          <div className="font-mono-sci text-[9px] tracking-[0.2em] text-[#42D6B0] uppercase">
            Laboratory Modules
          </div>
          <div className="mt-0.5 font-mono-sci text-[9px] text-[#91A6AE]">
            NEXORA // ACR-Q1
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation menu"
          className="rounded-lg border border-[#213A40] p-1 text-[#91A6AE] lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="q-scroll flex-1 space-y-1 overflow-y-auto p-2.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition ${
                active
                  ? 'border-[#42D6B0]/55 bg-[#10232A] text-[#E7F2F4] shadow-[inset_0_0_0_1px_rgba(66,214,176,0.18)]'
                  : 'border-transparent text-[#91A6AE] hover:border-[#213A40] hover:bg-[#0A151B] hover:text-[#E7F2F4]'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#42D6B0]' : ''}`} />
              <span className="flex-1 truncate text-xs font-medium">{item.label}</span>
              <span className="font-mono-sci text-[9px] text-[#526c75]">{item.num}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#213A40] p-3 font-mono-sci text-[8.5px] leading-relaxed text-[#91A6AE]">
        <div className="flex items-center gap-1.5 text-[#42D6B0]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#42D6B0]" />
          Active: {circuit.numQubits}Q · {circuit.operations.length} gates
        </div>
        <div className="mt-1 text-[#526c75]">
          Local classical state-vector simulation. No physical QPU connected.
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#04090C] text-[#E7F2F4]">
      {/* Top Research Facility Header */}
      <header className="q-glass z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#213A40] px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileNavOpen((v) => !v)}
            aria-label="Open modules navigation"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#213A40] bg-[#0A151B] text-[#42D6B0] lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => navigate('overview')}
            className="flex min-w-0 items-center gap-2.5 text-left"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#42D6B0]/45 bg-[#10232A]">
              <Atom className="h-4 w-4 text-[#42D6B0]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-bold tracking-[0.2em] text-[#E7F2F4]">
                  PROJECT QUANTUM
                </span>
                <span className="hidden rounded border border-[#213A40] bg-[#0A151B] px-1.5 py-0.5 font-mono-sci text-[8px] tracking-[0.14em] text-[#52C9E8] uppercase md:inline">
                  NEXORA
                </span>
              </div>
              <div className="hidden truncate font-mono-sci text-[8.5px] tracking-[0.14em] text-[#91A6AE] uppercase sm:block">
                Beyond Classical Computation · Advanced Computational Research
              </div>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 rounded-full border border-[#213A40] bg-[#04090C]/90 px-3 py-1 font-mono-sci text-[9.5px] text-[#91A6AE] md:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#42D6B0]" />
            <span className="text-[#E7F2F4]">{circuit.name}</span>
            <span>·</span>
            <span className="text-[#52C9E8]">‖ψ‖ = {currentSim.norm.toFixed(4)}</span>
          </div>
          <button
            type="button"
            onClick={() => navigate('live')}
            className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-[#42D6B0] px-3 text-[11px] font-semibold text-[#04090C] transition hover:bg-[#5eead4]"
          >
            <Play className="h-3 w-3" />
            <span className="hidden sm:inline">Live Lab</span>
          </button>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Desktop Sidebar */}
        <aside className="q-glass hidden h-full w-60 shrink-0 border-r border-[#213A40] lg:block xl:w-64">
          {sidebarContent}
        </aside>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div
            className="fixed inset-0 z-40 bg-[#04090C]/80 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileNavOpen(false)}
          >
            <aside
              className="q-glass h-full w-72 max-w-[82vw] border-r border-[#213A40]"
              onClick={(e) => e.stopPropagation()}
            >
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* Active Module Workspace */}
        <main className="q-grid-bg relative min-w-0 flex-1 overflow-hidden">
          {activeModule === 'overview' && (
            <OverviewModule
              circuit={circuit}
              savedExperiments={savedExperiments}
              onNavigate={navigate}
              onLoadSaved={(exp) => {
                handleChangeCircuit(structuredClone(exp.circuit));
                setActiveModule('circuit');
              }}
              onRenameSaved={handleRenameSaved}
              onDuplicateSaved={handleDuplicateSaved}
              onDeleteSaved={handleDeleteSaved}
            />
          )}
          {activeModule === 'processor' && <ProcessorLabModule />}
          {activeModule === 'circuit' && (
            <CircuitStudioModule
              circuit={circuit}
              onChangeCircuit={handleChangeCircuit}
              shots={shots}
              lastShotResult={lastShotResult}
              onRunShots={handleRunShots}
              onSaveExperiment={handleSaveExperiment}
              onOpenLiveExperiment={() => navigate('live')}
            />
          )}
          {activeModule === 'qubit' && <QubitExplorerModule />}
          {activeModule === 'engine' && <SimulationEngineModule circuit={circuit} />}
          {activeModule === 'live' && (
            <LiveExperimentModule
              circuit={circuit}
              onLoadPreset={handleChangeCircuit}
              shots={shots}
              onChangeShots={setShots}
            />
          )}
          {activeModule === 'entanglement' && <EntanglementLabModule />}
          {activeModule === 'algorithms' && (
            <AlgorithmLibraryModule
              onSendToLive={(c) => {
                handleChangeCircuit(c);
                navigate('live');
              }}
            />
          )}
          {activeModule === 'noise' && <NoiseAndQecModule circuit={circuit} />}
          {activeModule === 'archive' && <ResearchArchiveModule />}
        </main>
      </div>
      <AxiomCompanion
        projectName="PROJECT QUANTUM"
        accentHex="#42d6b0"
        positionClass="bottom-5 right-5"
        quickPrompts={['Where am I?', 'Explain Bell state', 'Noise vs ideal']}
        getLiveContext={() =>
          `Module=${activeModule}, Circuit="${circuit.name}", Qubits=${circuit.numQubits}, Gates=${circuit.operations.length}, Shots=${shots}`
        }
        localAnswer={(q, ctx) => {
          const l = q.toLowerCase();
          if (l.includes('bell') || l.includes('entangl')) {
            return `A **Bell State |Φ⁺⟩ = (|00⟩ + |11⟩)/√2** is produced by **H(q0)** followed by **CNOT(q0→q1)**. Its reduced single-qubit Bloch vector shrinks to the origin (maximally mixed), with concurrence **C = 1.0**.`;
          }
          if (l.includes('noise') || l.includes('kraus') || l.includes('qec')) {
            return `The **Noise & QEC Lab** applies real Kraus channels (bit-flip, phase-flip, depolarizing) and contrasts noisy probabilities against your ideal state-vector result. Note: this runs classically in TypeScript — no physical QPU is connected.`;
          }
          return `Synced to **PROJECT QUANTUM** (${ctx}). Every amplitude, Bloch vector, and shot histogram is computed directly by the local complex state-vector engine.`;
        }}
      />
    </div>
  );
}

export default App;
