interface ProbabilityChartProps {
  numQubits: number;
  theoretical: number[];
  sampled?: Record<string, number> | null;
  noisy?: number[] | null;
  secondaryLabel?: string;
  maxBars?: number;
}

export function ProbabilityChart({
  numQubits,
  theoretical,
  sampled,
  noisy,
  secondaryLabel = 'Sampled Freq',
  maxBars = 16,
}: ProbabilityChartProps) {
  const rows = theoretical
    .map((prob, idx) => {
      const bits = idx.toString(2).padStart(numQubits, '0');
      const sFreq = sampled ? sampled[bits] ?? 0 : null;
      const nFreq = noisy ? noisy[idx] ?? 0 : null;
      return { bits, prob, sFreq, nFreq, sortScore: Math.max(prob, sFreq ?? 0, nFreq ?? 0) };
    })
    .filter((r, _i, arr) => arr.length <= maxBars || r.sortScore > 0.002)
    .sort((a, b) => (theoretical.length <= maxBars ? a.bits.localeCompare(b.bits) : b.sortScore - a.sortScore))
    .slice(0, maxBars);

  if (rows.length === 0) {
    return <div className="py-6 text-center text-xs text-[#91A6AE]">No non-zero states.</div>;
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-4 font-mono-sci text-[9.5px] text-[#91A6AE]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-[#42D6B0]" />
          Theoretical P (|α|²)
        </span>
        {sampled && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-[#52C9E8]" />
            {secondaryLabel}
          </span>
        )}
        {noisy && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-[#F59E0B]" />
            Noisy Sim Freq
          </span>
        )}
      </div>

      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.bits} className="space-y-1">
            <div className="flex items-center justify-between font-mono-sci text-[10px]">
              <span className="text-[#E7F2F4]">|{r.bits}⟩</span>
              <div className="flex items-center gap-3 text-[9.5px]">
                <span className="text-[#42D6B0]">{(r.prob * 100).toFixed(1)}%</span>
                {r.sFreq !== null && (
                  <span className="text-[#52C9E8]">{(r.sFreq * 100).toFixed(1)}%</span>
                )}
                {r.nFreq !== null && (
                  <span className="text-[#F59E0B]">{(r.nFreq * 100).toFixed(1)}%</span>
                )}
              </div>
            </div>
            <div className="space-y-0.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0A151B]">
                <div
                  className="h-full rounded-full bg-[#42D6B0] transition-all duration-300"
                  style={{ width: `${Math.min(100, r.prob * 100)}%` }}
                />
              </div>
              {r.sFreq !== null && (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0A151B]">
                  <div
                    className="h-full rounded-full bg-[#52C9E8] transition-all duration-300"
                    style={{ width: `${Math.min(100, r.sFreq * 100)}%` }}
                  />
                </div>
              )}
              {r.nFreq !== null && (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0A151B]">
                  <div
                    className="h-full rounded-full bg-[#F59E0B] transition-all duration-300"
                    style={{ width: `${Math.min(100, r.nFreq * 100)}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
