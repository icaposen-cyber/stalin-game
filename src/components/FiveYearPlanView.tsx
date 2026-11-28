import React, { useState } from 'react';
import { FiveYearPlan, PlanSector } from '../types/game';
import { Factory, Minus, Plus, Zap } from 'lucide-react';

interface FiveYearPlanViewProps {
  plan: FiveYearPlan;
  stateResources: number;
  publicMorale: number;
  onShiftAllocation: (sectorId: PlanSector['id'], delta: number) => void;
  onTriggerStakhanoviteDrive: () => void;
}

export const FiveYearPlanView: React.FC<FiveYearPlanViewProps> = ({
  plan,
  stateResources,
  publicMorale,
  onShiftAllocation,
  onTriggerStakhanoviteDrive,
}) => {
  const [posterFailed, setPosterFailed] = useState(false);

  const progressPct = Math.min(100, Math.round((plan.totalAchieved / plan.totalTarget) * 100));
  const quartersRemaining = plan.quartersTotal - plan.quartersElapsed;
  const timeElapsedPct = Math.round((plan.quartersElapsed / plan.quartersTotal) * 100);
  const onTrack = progressPct >= timeElapsedPct - 5;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      {/* Left Column: Gosplan Poster & Overall Quota Status */}
      <div className="lg:col-span-4 bg-[#17191E] border border-white/10 rounded-lg overflow-hidden flex flex-col">
        <div className="relative h-64 bg-[#121316] overflow-hidden">
          {!posterFailed ? (
            <img
              src="./src/assets/images/five_year_plan_art_1795857647959.jpg"
              alt="Soviet Five-Year Plan industrial constructivist artwork"
              referrerPolicy="no-referrer"
              onError={() => setPosterFailed(true)}
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#2B1718] to-[#141519] p-6">
              <Factory className="w-12 h-12 text-[#D4A338] mb-2" />
              <span className="font-display text-sm text-[#F1EFEA]">GOSPLAN MOSCOW</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#17191E] via-[#17191E]/25 to-transparent" />
          <div className="absolute bottom-4 left-5 right-5">
            <div className="text-xs font-mono text-[#D4A338]">
              PLAN {plan.planNumber} · {plan.startYear}–{plan.endYear}
            </div>
            <h2 className="font-display text-xl font-bold text-[#F1EFEA] mt-0.5 leading-snug">
              {plan.title}
            </h2>
          </div>
        </div>

        <div className="p-5 flex-1 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs font-mono mb-1.5 tabular-nums">
                <span className="text-[#9CA3AF]">TOTAL PLAN FULFILLMENT</span>
                <span className={onTrack ? 'text-[#10B981]' : 'text-[#F59E0B]'}>
                  {progressPct}% ({plan.totalAchieved} / {plan.totalTarget})
                </span>
              </div>
              <div className="w-full h-3 bg-[#101216] border border-white/10 rounded overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    onTrack ? 'bg-[#D4A338]' : 'bg-[#C82829]'
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-mono tabular-nums pt-2">
              <div className="p-3 bg-[#121316] border border-white/10 rounded-md">
                <div className="text-[#9CA3AF]">QUARTERS LEFT</div>
                <div className="text-base font-semibold text-[#F1EFEA] mt-0.5">
                  {quartersRemaining} / {plan.quartersTotal}
                </div>
              </div>
              <div className="p-3 bg-[#121316] border border-white/10 rounded-md">
                <div className="text-[#9CA3AF]">SCHEDULE PACE</div>
                <div
                  className={`text-base font-semibold mt-0.5 ${
                    onTrack ? 'text-[#10B981]' : 'text-[#F59E0B]'
                  }`}
                >
                  {onTrack ? 'On Quota' : 'Behind'}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 space-y-3">
            <p className="text-xs text-[#9CA3AF] leading-relaxed">
              Fulfilling 100% of the Five-Year Plan grants +15% Absolute Control and a strategic industrial surplus. Failure triggers a severe Politburo crisis.
            </p>
            <button
              type="button"
              disabled={stateResources < 40}
              onClick={onTriggerStakhanoviteDrive}
              className={`w-full py-2.5 px-4 text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                stateResources >= 40
                  ? 'bg-[#D4A338] hover:bg-[#C2932D] text-[#121316] cursor-pointer'
                  : 'bg-[#252830] text-[#6B7280] cursor-not-allowed'
              }`}
            >
              <Zap className="w-4 h-4" />
              Emergency Quota Drive (40 Resources)
            </button>
          </div>
        </div>
      </div>

      {/* Right Column: Sector Budget Allocation */}
      <div className="lg:col-span-8 bg-[#17191E] border border-white/10 rounded-lg p-6 flex flex-col justify-between space-y-6">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/10">
            <div>
              <h3 className="font-display text-xl font-bold text-[#F1EFEA]">
                Gosplan Sector Allocations
              </h3>
              <p className="text-sm text-[#9CA3AF] mt-0.5">
                Shift state investment across Soviet industrial sectors. Higher Defense & Atomic allocation accelerates warhead assembly; Grain supports morale.
              </p>
            </div>
            <div className="text-xs font-mono text-[#9CA3AF] tabular-nums shrink-0">
              MORALE EFFICIENCY: {publicMorale >= 50 ? '100%' : `${Math.max(60, publicMorale + 35)}%`}
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {plan.sectors.map((sector) => {
              const sectorPct = Math.min(
                100,
                Math.round((sector.currentOutput / sector.targetOutput) * 100)
              );
              return (
                <div
                  key={sector.id}
                  className="p-4 bg-[#121316] border border-white/10 rounded-md space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-[#F1EFEA]">{sector.name}</div>
                      <div className="text-xs font-mono text-[#9CA3AF] mt-0.5 tabular-nums">
                        Output: {sector.currentOutput} / {sector.targetOutput} units ({sectorPct}%)
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Decrease allocation for ${sector.name}`}
                        disabled={sector.allocation <= 10}
                        onClick={() => onShiftAllocation(sector.id, -5)}
                        className="w-8 h-8 flex items-center justify-center rounded bg-[#1E2128] border border-white/10 text-[#F1EFEA] hover:bg-[#2A2E38] disabled:opacity-35 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-14 text-center font-mono text-sm font-semibold text-[#D4A338] tabular-nums">
                        {sector.allocation}%
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase allocation for ${sector.name}`}
                        disabled={sector.allocation >= 60}
                        onClick={() => onShiftAllocation(sector.id, 5)}
                        className="w-8 h-8 flex items-center justify-center rounded bg-[#1E2128] border border-white/10 text-[#F1EFEA] hover:bg-[#2A2E38] disabled:opacity-35 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="w-full h-2 bg-[#1D2027] rounded overflow-hidden">
                    <div
                      className="h-full bg-[#D4A338] transition-all duration-300"
                      style={{ width: `${sectorPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-[#9CA3AF]">
          <div>
            <span className="font-semibold text-[#F1EFEA]">Steel & Rail:</span> Generates surplus State Resources each quarter.
          </div>
          <div>
            <span className="font-semibold text-[#F1EFEA]">Defense & Atomic:</span> Feeds nuclear warhead assembly & Red Army strength.
          </div>
          <div>
            <span className="font-semibold text-[#F1EFEA]">Agriculture & Grain:</span> Buffers Public Morale against harsh labor decrees.
          </div>
        </div>
      </div>
    </div>
  );
};
