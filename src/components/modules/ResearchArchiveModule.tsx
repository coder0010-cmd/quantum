import { BookOpen, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ARCHIVE_CATEGORIES,
  ARCHIVE_ENTRIES,
  type ArchiveCategory,
} from '../../data/researchArchive';

export function ResearchArchiveModule() {
  const [category, setCategory] = useState<ArchiveCategory | 'All'>('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ARCHIVE_ENTRIES.filter((entry) => {
      if (category !== 'All' && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        entry.equation.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  return (
    <div className="q-scroll h-full overflow-y-auto p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-mono-sci text-[10px] tracking-[0.18em] text-[#42D6B0] uppercase">
            Module 10 · Scientific Literature &amp; Equations
          </div>
          <h2 className="mt-0.5 font-display text-xl font-semibold text-[#E7F2F4]">
            Quantum Research Archive
          </h2>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[#213A40] bg-[#04090C] px-3 py-1.5">
          <Search className="h-3.5 w-3.5 text-[#42D6B0]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search equations, topics, papers…"
            className="w-48 bg-transparent text-xs text-[#E7F2F4] placeholder-[#526c75] outline-none sm:w-64"
          />
        </div>
      </div>

      <div className="q-scroll flex gap-1.5 overflow-x-auto pb-1">
        {(['All', ...ARCHIVE_CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`shrink-0 rounded-full border px-3 py-1 text-[11px] transition ${
              category === cat
                ? 'border-[#42D6B0] bg-[#42D6B0]/15 text-[#42D6B0]'
                : 'border-[#213A40] bg-[#0A151B] text-[#91A6AE] hover:text-[#E7F2F4]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {filtered.map((entry) => (
          <article key={entry.id} className="q-glass-card flex flex-col justify-between rounded-2xl p-5 space-y-3">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-sci text-[9.5px] text-[#42D6B0]">
                  {entry.code} · {entry.category}
                </span>
                <BookOpen className="h-3.5 w-3.5 text-[#52C9E8]" />
              </div>
              <h3 className="font-display text-base font-semibold text-[#E7F2F4]">{entry.title}</h3>
              <div className="rounded-xl border border-[#213A40] bg-[#04090C] px-3 py-2 font-mono-sci text-[11px] text-[#52C9E8]">
                {entry.equation}
              </div>
              <p className="text-xs leading-relaxed text-[#91A6AE]">{entry.summary}</p>
              <ul className="list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-[#E7F2F4]/85">
                {entry.keyPoints.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </div>
            <div className="border-t border-[#213A40] pt-2.5 font-mono-sci text-[9.5px] text-[#91A6AE]">
              Source: {entry.reference}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
