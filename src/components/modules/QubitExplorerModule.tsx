import { RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { cAbs2, cArg, fmtComplex, fmtRadians, type Complex } from '../../quantum/complex';
import { applySingleUnitary, buildBlochState, computeBlochVectors } from '../../quantum/engine';
import { SINGLE_GATES, getSingleQubitMatrix, type SingleGateType } from '../../quantum/gates';
import { BlochSphere3D } from '../three/BlochSphere3D';

const PRESET_STATES: Array<{ label: string; theta: number; phi: number }> = [
  { label: '|0⟩', theta: 0, phi: 0 },
  { label: '|1⟩', theta: Math.PI, phi: 0 },
  { label: '|+⟩', theta: Math.PI / 2, phi: 0 },
  { label: '|−⟩', theta: Math.PI / 2, phi: Math.PI },
  { label: '|+i⟩', theta: Math.PI / 2, phi: Math.PI / 2 },
  { label: '|−i⟩', theta: Math.PI / 2, phi: -Math.PI / 2 },
];

export function QubitExplorerModule() {
  const [state, setState] = useState<Complex[]>(() => buildBlochState(0, 0));
  const [angle, setAngle] = useState(Math.PI / 2);
  const [history, setHistory] = useState<string[]>([]);

  const bloch = useMemo(() => computeBlochVectors(state, 1)[0], [state]);
  const p0 = cAbs2(state[0]);
  const p1 = cAbs2(state[1]);
  const relPhase = p0 > 1e-6 && p1 > 1e-6 ? cArg(state[1]) - cArg(state[0]) : 0;

  const applyGate = (g: SingleGateType) => {
    const u = getSingleQubitMatrix(g, angle);
    setState((prev) => applySingleUnitary(prev, 1, 0, u));
    setHistory((h) => [...h.slice(-9), g === 'RX' || g === 'RY' || g === 'RZ' ? `${g}(${fmtRadians(angle)})` : g]);
  };

  return (
    <div className="q-scroll h-full overflow-y-auto p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-mono-sci text-[10px] tracking-[0.18em] text-[#42D6B0] uppercase">
            Module 04 · Interactive Single-Qubit Geometry
          </div>
          <h2 className="mt-0.5 font-display text-xl font-semibold text-[#E7F2F4]">
            Qubit Explorer &amp; Bloch Sphere
          </h2>
        </div>
        <button
          type="button"
          onClick={() => {
            setState(buildBlochState(0, 0));
            setHistory([]);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#213A40] bg-[#0A151B] px-3 py-1.5 text-xs text-[#91A6AE] hover:text-[#E7F2F4]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to |0⟩
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* 3D Bloch Sphere */}
        <div className="q-glass q-grid-bg h-[380px] overflow-hidden rounded-2xl lg:col-span-6 lg:h-[460px]">
          <BlochSphere3D
            x={bloch.x}
            y={bloch.y}
            z={bloch.z}
            purity={bloch.purity}
            label={`|r| = ${bloch.radius.toFixed(3)} · Purity = ${bloch.purity.toFixed(3)}`}
          />
        </div>

        {/* Right Controls & Mathematical Inspector */}
        <div className="space-y-4 lg:col-span-6">
          {/* Ket & Complex Amplitudes */}
          <div className="q-glass-card rounded-2xl p-4 space-y-3">
            <div className="font-mono-sci text-[9.5px] tracking-[0.14em] text-[#42D6B0] uppercase">
              Mathematical State Vector
            </div>
            <div className="rounded-xl border border-[#213A40] bg-[#04090C] p-3 font-mono-sci text-xs text-[#E7F2F4]">
              |ψ⟩ = (<span className="text-[#42D6B0]">{fmtComplex(state[0], 3)}</span>)|0⟩ + (
              <span className="text-[#52C9E8]">{fmtComplex(state[1], 3)}</span>)|1⟩
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono-sci text-[10.5px] sm:grid-cols-4">
              <Stat label="P(|0⟩)" value={`${(p0 * 100).toFixed(1)}%`} color="#42D6B0" />
              <Stat label="P(|1⟩)" value={`${(p1 * 100).toFixed(1)}%`} color="#52C9E8" />
              <Stat label="θ Polar" value={fmtRadians(bloch.theta)} color="#E7F2F4" />
              <Stat label="φ Rel Phase" value={fmtRadians(relPhase)} color="#E7F2F4" />
            </div>
            <div className="grid grid-cols-3 gap-2 font-mono-sci text-[10px]">
              <Stat label="⟨X⟩" value={bloch.x.toFixed(3)} color="#91A6AE" />
              <Stat label="⟨Y⟩" value={bloch.y.toFixed(3)} color="#91A6AE" />
              <Stat label="⟨Z⟩" value={bloch.z.toFixed(3)} color="#91A6AE" />
            </div>
          </div>

          {/* Preset Basis States & θ/φ Sliders */}
          <div className="q-glass-card rounded-2xl p-4 space-y-3">
            <div className="font-mono-sci text-[9.5px] tracking-[0.14em] text-[#52C9E8] uppercase">
              Set Pure State |ψ(θ, φ)⟩
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_STATES.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setState(buildBlochState(p.theta, p.phi));
                    setHistory([`set ${p.label}`]);
                  }}
                  className="rounded-lg border border-[#213A40] bg-[#04090C] px-3 py-1.5 font-mono-sci text-xs text-[#E7F2F4] hover:border-[#42D6B0]"
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1">
                <div className="flex justify-between font-mono-sci text-[10px]">
                  <span className="text-[#91A6AE]">Polar θ</span>
                  <span className="text-[#42D6B0]">{fmtRadians(bloch.theta)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.PI}
                  step={0.02}
                  value={bloch.theta}
                  onChange={(e) => setState(buildBlochState(Number(e.target.value), bloch.phi))}
                  className="q-range w-full"
                />
              </label>
              <label className="space-y-1">
                <div className="flex justify-between font-mono-sci text-[10px]">
                  <span className="text-[#91A6AE]">Azimuthal φ</span>
                  <span className="text-[#52C9E8]">{fmtRadians(bloch.phi)}</span>
                </div>
                <input
                  type="range"
                  min={-Math.PI}
                  max={Math.PI}
                  step={0.02}
                  value={bloch.phi}
                  onChange={(e) => setState(buildBlochState(bloch.theta, Number(e.target.value)))}
                  className="q-range w-full"
                />
              </label>
            </div>
          </div>

          {/* Live Unitary Gate Transformations */}
          <div className="q-glass-card rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono-sci text-[9.5px] tracking-[0.14em] text-[#42D6B0] uppercase">
                Apply Unitary Gate Directly
              </span>
              <span className="font-mono-sci text-[9.5px] text-[#91A6AE]">
                Rotation θ = {fmtRadians(angle)}
              </span>
            </div>
            <input
              type="range"
              min={-Math.PI}
              max={Math.PI}
              step={Math.PI / 12}
              value={angle}
              onChange={(e) => setAngle(Number(e.target.value))}
              className="q-range w-full"
            />
            <div className="flex flex-wrap gap-1.5">
              {SINGLE_GATES.filter((g) => g !== 'I').map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => applyGate(g)}
                  className="rounded-xl border border-[#213A40] bg-[#0A151B] px-3 py-1.5 font-mono-sci text-xs font-semibold text-[#E7F2F4] transition hover:border-[#42D6B0] hover:text-[#42D6B0]"
                >
                  {g}
                </button>
              ))}
            </div>
            {history.length > 0 && (
              <div className="font-mono-sci text-[9.5px] text-[#91A6AE]">
                Sequence: <span className="text-[#52C9E8]">{history.join(' → ')}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-lg border border-[#213A40] bg-[#04090C] px-2.5 py-1.5">
      <div className="text-[8.5px] text-[#91A6AE]">{label}</div>
      <div className="font-semibold" style={{ color }}>{value}</div>
    </div>
  );
}
