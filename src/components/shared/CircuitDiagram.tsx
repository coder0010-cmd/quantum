import { Plus, X } from 'lucide-react';
import type { CircuitOperation, QuantumCircuit } from '../../quantum/engine';
import { GATE_META, formatGateLabel, type GateType } from '../../quantum/gates';

interface CircuitDiagramProps {
  circuit: QuantumCircuit;
  editable?: boolean;
  activeColumn?: number | null;
  selectedOpId?: string | null;
  minColumns?: number;
  pendingGate?: GateType | null;
  onCellClick?: (qubit: number, column: number) => void;
  onDropGate?: (gate: GateType, qubit: number, column: number) => void;
  onSelectOp?: (op: CircuitOperation) => void;
  onRemoveOp?: (opId: string) => void;
  onToggleInitialBit?: (qubit: number) => void;
}

export function CircuitDiagram({
  circuit,
  editable = false,
  activeColumn = null,
  selectedOpId = null,
  minColumns = 8,
  pendingGate = null,
  onCellClick,
  onDropGate,
  onSelectOp,
  onRemoveOp,
  onToggleInitialBit,
}: CircuitDiagramProps) {
  const maxCol = circuit.operations.reduce((m, o) => Math.max(m, o.column), -1);
  const cols = Math.max(minColumns, maxCol + 2);
  const colIndices = Array.from({ length: cols }, (_, i) => i);
  const qubits = Array.from({ length: circuit.numQubits }, (_, i) => i);

  const cellWidth = 64;
  const rowHeight = 56;
  const leftPad = 68;
  const totalWidth = leftPad + cols * cellWidth + 24;
  const totalHeight = 28 + qubits.length * rowHeight;

  return (
    <div className="q-scroll w-full overflow-x-auto rounded-xl border border-[#213A40] bg-[#04090C]/90 p-3">
      <div className="relative" style={{ width: totalWidth, height: totalHeight }}>
        {/* Column numbers & active highlight band */}
        {colIndices.map((c) => {
          const isCurrent = activeColumn === c;
          return (
            <div
              key={c}
              style={{ left: leftPad + c * cellWidth, width: cellWidth, height: totalHeight }}
              className={`pointer-events-none absolute top-0 flex flex-col items-center transition ${
                isCurrent
                  ? 'rounded-lg border border-[#42D6B0]/45 bg-[#42D6B0]/10'
                  : 'border-r border-[#213A40]/25'
              }`}
            >
              <span
                className={`mt-0.5 font-mono-sci text-[8.5px] ${
                  isCurrent ? 'font-semibold text-[#42D6B0]' : 'text-[#526c75]'
                }`}
              >
                t{c}
              </span>
            </div>
          );
        })}

        {/* Quantum wire lines & initial qubit labels */}
        {qubits.map((q) => {
          const y = 26 + q * rowHeight + rowHeight / 2;
          const initBit = circuit.initialBits[q] ?? 0;
          return (
            <div key={q}>
              <div
                style={{ left: 0, top: y - 16, width: leftPad - 6 }}
                className="absolute flex items-center justify-end gap-1.5"
              >
                <span className="font-mono-sci text-[10.5px] text-[#E7F2F4]">q{q}</span>
                <button
                  type="button"
                  disabled={!editable || !onToggleInitialBit}
                  onClick={() => onToggleInitialBit?.(q)}
                  title={editable ? 'Toggle initial basis state |0⟩ / |1⟩' : undefined}
                  className={`rounded border px-1.5 py-0.5 font-mono-sci text-[9.5px] transition ${
                    initBit === 1
                      ? 'border-[#52C9E8]/60 bg-[#52C9E8]/15 text-[#52C9E8]'
                      : 'border-[#213A40] bg-[#0A151B] text-[#91A6AE]'
                  } ${editable ? 'cursor-pointer hover:border-[#42D6B0]' : 'cursor-default'}`}
                >
                  |{initBit}⟩
                </button>
              </div>
              <div
                style={{ left: leftPad, top: y, width: cols * cellWidth }}
                className="pointer-events-none absolute h-px bg-[#213A40]"
              />
            </div>
          );
        })}

        {/* Interactive drop/click cells */}
        {editable &&
          qubits.map((q) =>
            colIndices.map((c) => {
              const occupied = circuit.operations.some(
                (o) =>
                  o.column === c &&
                  (o.targets.includes(q) || (o.controls ?? []).includes(q)),
              );
              const x = leftPad + c * cellWidth;
              const y = 26 + q * rowHeight;
              return (
                <button
                  key={`${q}-${c}`}
                  type="button"
                  onClick={() => onCellClick?.(q, c)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'copy';
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const gate = e.dataTransfer.getData('application/x-quantum-gate') as GateType;
                    if (gate && GATE_META[gate]) {
                      onDropGate?.(gate, q, c);
                    }
                  }}
                  aria-label={`Place gate on qubit ${q} column ${c}`}
                  style={{ left: x + 6, top: y + 6, width: cellWidth - 12, height: rowHeight - 12 }}
                  className={`group absolute flex items-center justify-center rounded-lg border border-transparent transition ${
                    occupied
                      ? 'pointer-events-none opacity-0'
                      : pendingGate
                        ? 'hover:border-[#42D6B0]/60 hover:bg-[#42D6B0]/12'
                        : 'hover:border-[#213A40] hover:bg-[#10232A]/40'
                  }`}
                >
                  {!occupied && (
                    <Plus className="h-3 w-3 text-[#42D6B0]/0 transition group-hover:text-[#42D6B0]/70" />
                  )}
                </button>
              );
            }),
          )}

        {/* Vertical multi-qubit connector lines */}
        <svg
          width={totalWidth}
          height={totalHeight}
          className="pointer-events-none absolute inset-0"
        >
          {circuit.operations.map((op) => {
            const allQ = [...(op.controls ?? []), ...op.targets];
            if (allQ.length < 2) return null;
            const minQ = Math.min(...allQ);
            const maxQ = Math.max(...allQ);
            const cx = leftPad + op.column * cellWidth + cellWidth / 2;
            const y1 = 26 + minQ * rowHeight + rowHeight / 2;
            const y2 = 26 + maxQ * rowHeight + rowHeight / 2;
            return (
              <line
                key={`line-${op.id}`}
                x1={cx}
                y1={y1}
                x2={cx}
                y2={y2}
                stroke={selectedOpId === op.id ? '#42D6B0' : '#52C9E8'}
                strokeWidth={2}
                opacity={0.85}
              />
            );
          })}
        </svg>

        {/* Gate nodes */}
        {circuit.operations.map((op) => {
          const meta = GATE_META[op.gate];
          const isSelected = selectedOpId === op.id;
          const isColActive = activeColumn === op.column;
          const cx = leftPad + op.column * cellWidth + cellWidth / 2;

          return (
            <div key={op.id}>
              {/* Control dots */}
              {(op.controls ?? []).map((cq) => {
                const cy = 26 + cq * rowHeight + rowHeight / 2;
                return (
                  <button
                    key={`${op.id}-ctrl-${cq}`}
                    type="button"
                    onClick={() => onSelectOp?.(op)}
                    title={`${op.gate} control on q${cq}`}
                    style={{ left: cx - 7, top: cy - 7 }}
                    className={`absolute h-3.5 w-3.5 rounded-full border-2 transition ${
                      isSelected || isColActive
                        ? 'border-[#42D6B0] bg-[#42D6B0] shadow-[0_0_12px_rgba(66,214,176,0.7)]'
                        : 'border-[#52C9E8] bg-[#52C9E8]'
                    }`}
                  />
                );
              })}

              {/* Target boxes / symbols */}
              {op.targets.map((tq) => {
                const cy = 26 + tq * rowHeight + rowHeight / 2;
                const isCnotTarget = op.gate === 'CNOT' || op.gate === 'TOFFOLI';
                const isSwapTarget = op.gate === 'SWAP';

                return (
                  <div
                    key={`${op.id}-tgt-${tq}`}
                    style={{ left: cx - 22, top: cy - 18, width: 44, height: 36 }}
                    className="group absolute flex items-center justify-center"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectOp?.(op)}
                      title={`${meta.name} on q${tq}`}
                      className={`flex h-9 min-w-9 items-center justify-center rounded-lg border px-1.5 font-mono-sci text-[10.5px] font-semibold transition ${
                        isCnotTarget
                          ? 'h-8 w-8 rounded-full border-2 border-[#52C9E8] bg-[#0A151B] text-base text-[#52C9E8]'
                          : isSwapTarget
                            ? 'h-8 w-8 rounded-full border border-[#818CF8]/60 bg-[#0A151B] text-sm text-[#a5b4fc]'
                            : 'bg-[#10232A] text-[#E7F2F4]'
                      } ${
                        isSelected
                          ? 'ring-2 ring-[#42D6B0] border-[#42D6B0]'
                          : isColActive
                            ? 'border-[#42D6B0] shadow-[0_0_14px_rgba(66,214,176,0.35)]'
                            : !isCnotTarget && !isSwapTarget
                              ? 'border-[#213A40] hover:border-[#42D6B0]/65'
                              : ''
                      }`}
                      style={
                        !isCnotTarget && !isSwapTarget
                          ? { borderColor: isSelected ? '#42D6B0' : `${meta.accentHex}70`, color: meta.accentHex }
                          : undefined
                      }
                    >
                      {isCnotTarget ? '⊕' : isSwapTarget ? '×' : op.angle !== undefined && meta.parameterized ? op.gate : formatGateLabel(op.gate, op.angle)}
                    </button>

                    {editable && onRemoveOp && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveOp(op.id);
                        }}
                        aria-label={`Remove ${op.gate}`}
                        className="absolute -top-2 -right-2 hidden h-4 w-4 items-center justify-center rounded-full border border-[#213A40] bg-[#04090C] text-[#91A6AE] hover:border-red-400 hover:text-red-300 group-hover:flex"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
