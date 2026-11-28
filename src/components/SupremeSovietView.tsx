import React, { useState } from 'react';
import { LawCategory, LawDecree } from '../types/game';
import { Scale } from 'lucide-react';

interface SupremeSovietViewProps {
  laws: LawDecree[];
  politicalCapital: number;
  onToggleLaw: (lawId: string) => void;
}

export const SupremeSovietView: React.FC<SupremeSovietViewProps> = ({
  laws,
  politicalCapital,
  onToggleLaw,
}) => {
  const [filter, setFilter] = useState<'ALL' | LawCategory>('ALL');

  const filteredLaws = filter === 'ALL' ? laws : laws.filter((l) => l.category === filter);
  const activeCount = laws.filter((l) => l.enacted).length;

  return (
    <div className="space-y-6">
      {/* Header & Category Segmented Control */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#D4A338] mb-1">
            <span>SUPREME SOVIET LEGISLATIVE LEDGER</span>
            <span aria-hidden="true">/</span>
            <span className="tabular-nums">{activeCount} ACTIVE DECREES</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-[#F1EFEA]">
            State Laws & Decrees
          </h2>
          <p className="text-sm text-[#9CA3AF] mt-1">
            Enact statutory decrees to accelerate Five-Year Plan output, expand atomic research, or tighten internal security.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#181A20] border border-white/10 rounded-md self-start">
          {(['ALL', 'Economic', 'Security', 'Military'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === cat
                  ? 'bg-[#2A2D35] text-white'
                  : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              {cat === 'ALL' ? 'All Decrees' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Laws Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredLaws.map((law) => {
          const canAfford = politicalCapital >= law.costCapital;
          return (
            <div
              key={law.id}
              className={`flex flex-col justify-between p-5 rounded-lg border transition-colors ${
                law.enacted
                  ? 'bg-[#1D2027] border-[#D4A338]/55'
                  : 'bg-[#17191E] border-white/10'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#9CA3AF] mb-2">
                  <span className="font-mono text-[#D4A338]">{law.category}</span>
                  <span className="font-mono tabular-nums">
                    {law.enacted ? 'In Force' : `${law.costCapital} Political Capital`}
                  </span>
                </div>

                <h3 className="font-display text-lg font-semibold text-[#F1EFEA] leading-snug">
                  {law.title}
                </h3>

                <p className="text-sm text-[#C4C1B8] mt-2 leading-relaxed">
                  {law.summary}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-white/10 space-y-4">
                <div className="text-xs font-mono text-[#D4A338] tabular-nums leading-relaxed">
                  {law.effectsText}
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5 text-xs text-[#9CA3AF]">
                    <Scale className="w-3.5 h-3.5" />
                    {law.enacted ? 'Active Statute' : 'Draft Decree'}
                  </span>

                  {law.enacted ? (
                    <button
                      type="button"
                      onClick={() => onToggleLaw(law.id)}
                      className="px-3.5 py-2 text-xs font-medium bg-[#272A32] hover:bg-[#323640] text-[#E5E7EB] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Repeal Law
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onToggleLaw(law.id)}
                      className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        canAfford
                          ? 'bg-[#C82829] hover:bg-[#B02021] text-white cursor-pointer'
                          : 'bg-[#252830] text-[#6B7280] cursor-not-allowed'
                      }`}
                    >
                      Enact Law
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
