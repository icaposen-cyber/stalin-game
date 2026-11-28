import React from 'react';
import { Official, PropagandaCampaign } from '../types/game';
import { Radio, UserX, ShieldAlert } from 'lucide-react';

interface InternalPoliticsViewProps {
  officials: Official[];
  campaigns: PropagandaCampaign[];
  politicalCapital: number;
  stateResources: number;
  onPurgeOfficial: (officialId: string, sendToGulag?: boolean) => void;
  onGeneralPurge: () => void;
  onLaunchCampaign: (campaignId: string) => void;
}

export const InternalPoliticsView: React.FC<InternalPoliticsViewProps> = ({
  officials,
  campaigns,
  politicalCapital,
  stateResources,
  onPurgeOfficial,
  onGeneralPurge,
  onLaunchCampaign,
}) => {
  const highRiskCount = officials.filter(
    (o) => !o.purged && o.ambition - o.loyalty >= 15
  ).length;

  return (
    <div className="space-y-8">
      {/* Section 1: Politburo & Purges */}
      <section className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-[#D4A338] mb-1">
              <span>INTERNAL SECURITY & POLITBURO</span>
              <span aria-hidden="true">/</span>
              <span className="tabular-nums">{highRiskCount} HIGH-AMBITION RIVALS</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#F1EFEA]">
              Politburo Purges & Loyalty Watch
            </h2>
            <p className="text-sm text-[#9CA3AF] mt-1">
              Officials whose Ambition surpasses Loyalty threaten sabotage or coup attempts. Purge rivals to assert absolute control, at the cost of administrative competence.
            </p>
          </div>

          <button
            type="button"
            disabled={politicalCapital < 25}
            onClick={onGeneralPurge}
            className={`px-4 py-2.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
              politicalCapital >= 25
                ? 'bg-[#C82829] hover:bg-[#B02021] text-white cursor-pointer'
                : 'bg-[#252830] text-[#6B7280] cursor-not-allowed'
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            Apparatus Purge (25 Capital)
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {officials.map((official) => {
            const plotRisk = official.ambition - official.loyalty;
            const isThreat = !official.purged && plotRisk >= 15;
            const canPurge = !official.purged && politicalCapital >= 18;

            return (
              <div
                key={official.id}
                className={`p-5 rounded-lg border flex flex-col justify-between ${
                  isThreat
                    ? 'bg-[#1F1A1D] border-[#C82829]/50'
                    : 'bg-[#17191E] border-white/10'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#9CA3AF] mb-1.5">
                    <span className="font-mono text-[#D4A338]">{official.department}</span>
                    <span className="font-mono">
                      {official.purged
                        ? 'Loyalist Replacement'
                        : isThreat
                          ? 'Plot Risk Elevated'
                          : 'Compliant'}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-semibold text-[#F1EFEA]">
                    {official.name}
                  </h3>
                  <div className="text-xs text-[#9CA3AF] mt-0.5">{official.role}</div>

                  <p className="text-sm text-[#C4C1B8] mt-3 leading-relaxed">
                    {official.biography}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-white/10 space-y-3">
                  {/* Meters */}
                  <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                    <div>
                      <div className="text-[#9CA3AF]">LOYALTY</div>
                      <div
                        className={`font-semibold mt-0.5 ${
                          official.loyalty < 55 ? 'text-[#F59E0B]' : 'text-[#10B981]'
                        }`}
                      >
                        {official.loyalty}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[#9CA3AF]">AMBITION</div>
                      <div
                        className={`font-semibold mt-0.5 ${
                          official.ambition > 70 ? 'text-[#C82829]' : 'text-[#F1EFEA]'
                        }`}
                      >
                        {official.ambition}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[#9CA3AF]">SKILL</div>
                      <div className="text-[#F1EFEA] font-semibold mt-0.5">
                        {official.competence}%
                      </div>
                    </div>
                  </div>

                  <div className="text-xs font-mono text-[#D4A338]">{official.bonusLabel}</div>

                  {!official.purged ? (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={!canPurge}
                        onClick={() => onPurgeOfficial(official.id, false)}
                        className={`py-2 px-2.5 text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                          canPurge
                            ? 'bg-[#2B2023] hover:bg-[#C82829] text-[#F1EFEA] border border-[#C82829]/40 cursor-pointer'
                            : 'bg-[#22252C] text-[#6B7280] cursor-not-allowed'
                        }`}
                      >
                        <UserX className="w-3.5 h-3.5" />
                        Purge (18)
                      </button>
                      <button
                        type="button"
                        disabled={!canPurge}
                        onClick={() => onPurgeOfficial(official.id, true)}
                        className={`py-2 px-2.5 text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                          canPurge
                            ? 'bg-[#25211A] hover:bg-[#9E7318] text-[#FDE68A] border border-[#D4A338]/40 cursor-pointer'
                            : 'bg-[#22252C] text-[#6B7280] cursor-not-allowed'
                        }`}
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Send to Gulag
                      </button>
                    </div>
                  ) : (
                    <div className="w-full py-2 px-3 text-xs font-mono text-center text-[#9CA3AF] bg-[#121316] rounded-md border border-white/5">
                      Predecessor Purged · Loyalist Installed
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: State-Controlled Propaganda Campaigns */}
      <section className="space-y-5 pt-4 border-t border-white/10">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#D4A338] mb-1">
            <span>AGITPROP & STATE MEDIA</span>
            <span aria-hidden="true">/</span>
            <span>PRAVDA · TASS · RADIO MOSCOW</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-[#F1EFEA]">
            State-Controlled Propaganda Campaigns
          </h2>
          <p className="text-sm text-[#9CA3AF] mt-1">
            Fund multi-quarter media drives to elevate Public Morale, strengthen Absolute Control, and mobilize labor for the Five-Year Plan.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {campaigns.map((camp) => {
            const isActive = camp.activeRemaining > 0;
            const canAfford = stateResources >= camp.costResources && !isActive;

            return (
              <div
                key={camp.id}
                className={`p-5 rounded-lg border flex flex-col justify-between ${
                  isActive
                    ? 'bg-[#1D2027] border-[#D4A338]/55'
                    : 'bg-[#17191E] border-white/10'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#9CA3AF] mb-2">
                    <span className="font-mono text-[#D4A338]">{camp.outlet}</span>
                    <span className="font-mono tabular-nums">
                      {isActive
                        ? `Broadcasting · ${camp.activeRemaining} qtrs left`
                        : `${camp.costResources} State Resources`}
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-semibold text-[#F1EFEA]">
                    {camp.title}
                  </h3>
                  <p className="text-sm text-[#C4C1B8] mt-2 leading-relaxed">{camp.summary}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs font-mono text-[#D4A338] tabular-nums">
                    {camp.effectsText}
                  </div>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onLaunchCampaign(camp.id)}
                    className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#262A34] text-[#D4A338] cursor-default'
                        : canAfford
                          ? 'bg-[#D4A338] hover:bg-[#C2932D] text-[#121316] cursor-pointer'
                          : 'bg-[#252830] text-[#6B7280] cursor-not-allowed'
                    }`}
                  >
                    <Radio className="w-3.5 h-3.5" />
                    {isActive ? 'Active Campaign' : 'Run Campaign'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
