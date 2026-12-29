import type { QuantumCircuit, ShotResult, SimulationResult } from './engine.ts';
import { fmtComplex } from './complex.ts';
import { formatGateLabel } from './gates.ts';

const STORAGE_KEY = 'nexora.project-quantum.experiments.v1';

export interface SavedExperiment {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  circuit: QuantumCircuit;
  lastShots?: number;
  summary?: string;
}

export function loadSavedExperiments(): SavedExperiment[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SavedExperiment[]) : [];
  } catch {
    return [];
  }
}

export function persistSavedExperiments(items: SavedExperiment[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain'): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

export function generateExperimentMarkdownReport(
  circuit: QuantumCircuit,
  sim: SimulationResult,
  shots: ShotResult | null,
): string {
  const lines: string[] = [
    `# PROJECT QUANTUM — Experiment Report`,
    `**Experiment:** ${circuit.name}`,
    `**Generated:** ${new Date().toISOString()}`,
    `**Engine:** Local TypeScript State-Vector Simulator (Big-Endian |q₀…qₙ₋₁⟩)`,
    `**Disclaimer:** Classical simulation only — not connected to physical quantum hardware.`,
    '',
    `## Configuration`,
    `- Qubits: ${circuit.numQubits}`,
    `- Initial state: |${circuit.initialBits.slice(0, circuit.numQubits).join('')}⟩`,
    `- Operations: ${sim.sortedOps.length}`,
    `- State norm: ${sim.norm.toFixed(8)}`,
    sim.concurrence2Q !== null ? `- 2-Qubit Concurrence: ${sim.concurrence2Q.toFixed(4)}` : '',
    '',
    `## Applied Gate Sequence`,
    ...sim.sortedOps.map((op, i) => {
      const targetStr = op.targets.map((t) => `q${t}`).join(', ');
      const ctrlStr = op.controls?.length ? ` (ctrl: ${op.controls.map((c) => `q${c}`).join(', ')})` : '';
      return `${i + 1}. \`${formatGateLabel(op.gate, op.angle)}\` on ${targetStr}${ctrlStr} [col ${op.column}]`;
    }),
    '',
    `## Final State Vector & Theoretical Probabilities`,
    '| Basis | Amplitude | Theoretical P | Sampled Freq | Counts |',
    '| --- | --- | ---: | ---: | ---: |',
    ...sim.finalState
      .map((amp, i) => {
        const bits = i.toString(2).padStart(sim.numQubits, '0');
        const p = sim.probabilities[i];
        const count = shots?.counts[bits] ?? 0;
        const freq = shots ? ((shots.frequencies[bits] ?? 0) * 100).toFixed(2) + '%' : '—';
        if (p < 1e-6 && count === 0) return null;
        return `| \`|${bits}⟩\` | \`${fmtComplex(amp, 4)}\` | ${(p * 100).toFixed(2)}% | ${freq} | ${shots ? count : '—'} |`;
      })
      .filter((x): x is string => x !== null),
  ];
  return lines.filter((l) => l !== '').join('\n');
}
