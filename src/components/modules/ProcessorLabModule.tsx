import { Eye, EyeOff, Tag } from 'lucide-react';
import { useState } from 'react';
import { PROCESSOR_COMPONENTS } from '../../data/processorData';
import { QuantumProcessor3D, type ProcessorPartId } from '../three/QuantumProcessor3D';

export function ProcessorLabModule() {
  const [selectedPart, setSelectedPart] = useState<ProcessorPartId>('qpu-die');
  const [showAnnotations, setShowAnnotations] = useState(true);
  const [visibleLayers, setVisibleLayers] = useState<Record<ProcessorPartId, boolean>>({
    shield: true,
    flanges: true,
    coax: true,
    attenuators: true,
    'qpu-die': true,
    resonators: true,
    readout: true,
  });

  const spec =
    PROCESSOR_COMPONENTS.find((c) => c.id === selectedPart) ?? PROCESSOR_COMPONENTS[4];

  return (
    <div className="flex h-full flex-col overflow-hidden lg:flex-row">
      {/* Left Layer Controls */}
      <aside className="q-glass q-scroll flex w-full shrink-0 flex-col border-b border-[#213A40] lg:w-72 lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between border-b border-[#213A40] px-4 py-3">
          <div>
            <div className="font-mono-sci text-[9.5px] font-semibold tracking-[0.16em] text-[#42D6B0] uppercase">
              Processor Architecture
            </div>
            <div className="text-[10.5px] text-[#91A6AE]">Conceptual Cryostat Stack</div>
          </div>
          <button
            type="button"
            onClick={() => setShowAnnotations((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono-sci text-[9px] transition ${
              showAnnotations
                ? 'border-[#42D6B0]/60 bg-[#42D6B0]/12 text-[#42D6B0]'
                : 'border-[#213A40] text-[#91A6AE]'
            }`}
          >
            <Tag className="h-3 w-3" />
            Pins
          </button>
        </div>

        <div className="q-scroll flex gap-1.5 overflow-x-auto p-3 lg:flex-1 lg:flex-col lg:overflow-y-auto">
          {PROCESSOR_COMPONENTS.map((comp) => {
            const active = selectedPart === comp.id;
            const visible = visibleLayers[comp.id];
            return (
              <div
                key={comp.id}
                className={`flex shrink-0 items-center rounded-xl border transition lg:w-full ${
                  active
                    ? 'border-[#42D6B0]/60 bg-[#10232A] text-[#E7F2F4]'
                    : 'border-[#213A40]/70 bg-[#04090C]/70 text-[#91A6AE] hover:border-[#42D6B0]/35'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedPart(comp.id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5 text-left"
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: comp.accentHex, opacity: visible ? 1 : 0.25 }}
                  />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium text-[#E7F2F4]">{comp.name}</div>
                    <div className="font-mono-sci text-[9px] text-[#91A6AE]">
                      {comp.code} · {comp.layer}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setVisibleLayers((p) => ({ ...p, [comp.id]: !p[comp.id] }))
                  }
                  aria-label={`${visible ? 'Hide' : 'Show'} ${comp.name}`}
                  className="mr-2 rounded-lg p-1.5 text-[#91A6AE] hover:text-[#E7F2F4]"
                >
                  {visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5 opacity-50" />}
                </button>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Center 3D Viewport */}
      <div className="q-grid-bg relative flex-1 min-h-[280px]">
        <QuantumProcessor3D
          selectedPart={selectedPart}
          onSelectPart={setSelectedPart}
          visibleLayers={visibleLayers}
          showAnnotations={showAnnotations}
        />
      </div>

      {/* Right Technical Specification Panel */}
      <aside className="q-glass q-scroll w-full shrink-0 overflow-y-auto border-t border-[#213A40] p-5 lg:w-80 lg:border-t-0 lg:border-l">
        <div className="font-mono-sci text-[9.5px] tracking-[0.16em] text-[#42D6B0] uppercase">
          {spec.code} · {spec.layer}
        </div>
        <h2 className="mt-1 font-display text-lg font-semibold text-[#E7F2F4]">{spec.name}</h2>
        <div className="mt-1 inline-block rounded-full border border-[#52C9E8]/35 bg-[#52C9E8]/10 px-2.5 py-0.5 font-mono-sci text-[9px] text-[#52C9E8]">
          {spec.tempLabel}
        </div>

        <p className="mt-3 text-xs leading-relaxed text-[#91A6AE]">{spec.summary}</p>

        <div className="mt-4 rounded-xl border border-[#213A40] bg-[#04090C]/90 p-3.5">
          <div className="font-mono-sci text-[9px] tracking-[0.14em] text-[#42D6B0] uppercase">
            Physical Role
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#E7F2F4]">{spec.physicsRole}</p>
        </div>

        <div className="mt-3 rounded-xl border border-[#213A40] bg-[#04090C]/90 p-3.5">
          <div className="font-mono-sci text-[9px] tracking-[0.14em] text-[#52C9E8] uppercase">
            Engineering Notes
          </div>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[11.5px] leading-relaxed text-[#91A6AE]">
            {spec.educationalSpecs.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="mt-3 rounded-xl border border-amber-400/25 bg-amber-500/8 p-3.5 text-[11px] leading-relaxed text-amber-100/85">
          <div className="mb-1 font-mono-sci text-[9px] text-amber-300 uppercase">
            Decoherence &amp; Noise Sensitivity
          </div>
          {spec.decoherenceNote}
        </div>
      </aside>
    </div>
  );
}
