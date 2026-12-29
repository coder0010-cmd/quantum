import { CheckCircle2, Play, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { fmtComplex } from '../../quantum/complex';
import { simulateCircuit, type QuantumCircuit } from '../../quantum/engine';
import { runEngineValidationSuite, type ValidationCheckResult } from '../../quantum/validation';

export function SimulationEngineModule({ circuit }: { circuit: QuantumCircuit }) {
  const sim = useMemo(() => simulateCircuit(circuit), [circuit]);
  const [checks, setChecks] = useState<ValidationCheckResult[]>(() => runEngineValidationSuite());

  const passedCount = checks.filter((c) => c.passed).length;

  return (
    <div className="q-scroll h-full overflow-y-auto p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-mono-sci text-[10px] tracking-[0.18em] text-[#42D6B0] uppercase">
            Module 05 · Pure TypeScript State-Vector Core
          </div>
          <h2 className="mt-0.5 font-display text-xl font-semibold text-[#E7F2F4]">
            Simulation Engine &amp; Verification Suite
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setChecks(runEngineValidationSuite())}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#42D6B0] px-4 py-2 text-xs font-semibold text-[#04090C] hover:bg-[#5eead4]"
        >
          <Play className="h-3.5 w-3.5" />
          Re-Run Mathematical Tests
        </button>
      </div>

      {/* Engine Architecture Stats */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <InfoCard label="Hilbert Dimension (2ⁿ)" value={`${1 << sim.numQubits}`} sub={`${sim.numQubits} qubit register (max 6)`} color="#42D6B0" />
        <InfoCard label="State-Vector Norm" value={sim.norm.toFixed(8)} sub="Unitary conservation check" color="#52C9E8" />
        <InfoCard label="Validation Proofs" value={`${passedCount} / ${checks.length}`} sub="Gates, entanglement & algos" color={passedCount === checks.length ? '#42D6B0' : '#F59E0B'} />
        <InfoCard label="Bit Ordering" value="Big-Endian" sub="|q₀q₁…qₙ₋₁⟩ (q₀ = MSB)" color="#E7F2F4" />
      </div>

      {/* Validation Suite Table */}
      <div className="q-glass-card rounded-2xl p-4 space-y-3">
        <div className="font-mono-sci text-[9.5px] tracking-[0.16em] text-[#42D6B0] uppercase">
          Live Automated Engine Validation Proofs
        </div>
        <div className="space-y-2">
          {checks.map((c) => (
            <div
              key={c.id}
              className="flex flex-col gap-2 rounded-xl border border-[#213A40] bg-[#04090C]/90 p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2.5">
                {c.passed ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#42D6B0]" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                )}
                <div>
                  <div className="text-xs font-semibold text-[#E7F2F4]">{c.name}</div>
                  <div className="text-[11px] text-[#91A6AE]">{c.detail}</div>
                </div>
              </div>
              <div className="font-mono-sci text-[10px] sm:text-right">
                <div className="text-[#42D6B0]">{c.observed}</div>
                <div className="text-[#91A6AE]">exp: {c.expected}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Active Circuit Full Complex Amplitude Register */}
      <div className="q-glass-card rounded-2xl p-4 space-y-3">
        <div className="font-mono-sci text-[9.5px] tracking-[0.16em] text-[#52C9E8] uppercase">
          Active Circuit State-Vector Table — {circuit.name}
        </div>
        <div className="q-scroll max-h-72 overflow-y-auto">
          <table className="w-full text-left font-mono-sci text-[10.5px]">
            <thead className="sticky top-0 bg-[#0A151B] text-[9.5px] text-[#91A6AE] uppercase">
              <tr>
                <th className="px-3 py-2">Basis</th>
                <th className="px-3 py-2">Complex Amplitude α</th>
                <th className="px-3 py-2 text-right">Probability |α|²</th>
                <th className="px-3 py-2 text-right">Phase (rad)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#213A40]/50">
              {sim.finalState.map((amp, i) => {
                const p = sim.probabilities[i];
                const ph = p > 1e-8 ? Math.atan2(amp.im, amp.re).toFixed(3) : '—';
                return (
                  <tr key={i} className={p > 1e-6 ? 'bg-[#04090C]/70 text-[#E7F2F4]' : 'text-[#526c75]'}>
                    <td className="px-3 py-1.5">|{i.toString(2).padStart(sim.numQubits, '0')}⟩</td>
                    <td className="px-3 py-1.5">{fmtComplex(amp, 4)}</td>
                    <td className="px-3 py-1.5 text-right">{(p * 100).toFixed(3)}%</td>
                    <td className="px-3 py-1.5 text-right">{ph}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function InfoCard({ label, value, sub, color }: { label: string; value: string; sub: string; color: string }) {
  return (
    <div className="q-glass-card rounded-2xl p-4">
      <div className="font-mono-sci text-[9px] tracking-[0.12em] text-[#91A6AE] uppercase">{label}</div>
      <div className="mt-1 font-display text-xl font-bold" style={{ color }}>{value}</div>
      <div className="mt-0.5 text-[10.5px] text-[#91A6AE]">{sub}</div>
    </div>
  );
}
