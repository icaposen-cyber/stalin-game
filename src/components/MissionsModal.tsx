import React from 'react';
import { CheckCircle2, Crosshair, MapPin, Target, X } from 'lucide-react';
import { Mission, NationRegion } from '../types/game';

interface MissionsModalProps {
  missions: Mission[];
  regions: NationRegion[];
  currentLocationId: string;
  onTravelToTarget: (locationId: string) => void;
  onClose: () => void;
}

const getLocName = (locId: string, regions: NationRegion[]): string => {
  if (locId === 'office') return 'Kremlin 5-Room Palace Wing';
  if (locId === 'bunker') return 'Deep Nuclear Bunker (Object-42)';
  if (locId === 'gulag') return 'Kolyma Gulag Camp';
  const reg = regions.find((r) => r.id === locId);
  return reg ? `${reg.name} (${reg.capital})` : locId;
};

export const MissionsModal: React.FC<MissionsModalProps> = ({
  missions,
  regions,
  currentLocationId,
  onTravelToTarget,
  onClose,
}) => {
  const completedCount = missions.filter((m) => m.completed).length;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-6 bg-black/80"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-[920px] max-h-[92dvh] sm:max-h-[86vh] bg-[#15171C] border border-white/15 rounded-lg flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3 sm:py-4 border-b border-white/10 bg-[#121316]">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <Target className="w-5 h-5 text-[#D4A338] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#F1EFEA] truncate">
                Kremlin Operations &amp; Field Missions
              </h2>
              <p className="text-[11px] sm:text-xs font-mono text-[#9CA3AF]">
                {completedCount} / {missions.length} OPERATIONS COMPLETED
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 sm:py-1.5 bg-[#23262E] hover:bg-[#2E323D] text-[#E5E7EB] text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            Close
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 sm:p-6 space-y-3.5 sm:space-y-4">
          {missions.map((mission) => {
            const pct = Math.min(100, Math.round((mission.progress / mission.goalCount) * 100));
            const targetName = getLocName(mission.targetLocationId, regions);
            const alreadyHere = currentLocationId === mission.targetLocationId;

            const rewardParts: string[] = [];
            if (mission.rewardControl > 0) rewardParts.push(`+${mission.rewardControl}% Control`);
            if (mission.rewardResources > 0) rewardParts.push(`+${mission.rewardResources} Resources`);
            if (mission.rewardCapital > 0) rewardParts.push(`+${mission.rewardCapital} Capital`);
            if (mission.rewardPlanBoost > 0) rewardParts.push(`+${mission.rewardPlanBoost} Plan Output`);
            if (mission.rewardWarheads > 0) rewardParts.push(`+${mission.rewardWarheads} Nuclear Warhead`);

            return (
              <div
                key={mission.id}
                className={`p-5 rounded-lg border transition-colors ${
                  mission.completed
                    ? 'bg-[#131915] border-[#2E7D32]/40 opacity-85'
                    : 'bg-[#191C23] border-white/10'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5 max-w-xl">
                    <div className="flex items-center gap-2">
                      {mission.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
                      ) : (
                        <Crosshair className="w-4 h-4 text-[#D4A338] shrink-0" />
                      )}
                      <h3 className="font-display text-base font-bold text-[#F1EFEA]">
                        {mission.title}
                      </h3>
                      <span className="text-xs font-mono text-[#D4A338]">
                        {mission.progress} / {mission.goalCount}
                      </span>
                    </div>

                    <p className="text-sm text-[#C4C1B8] leading-relaxed">{mission.description}</p>

                    <div className="flex flex-wrap items-center gap-4 text-xs font-mono pt-1">
                      <span className="text-[#93C5FD]">Target: {targetName}</span>
                      <span className="text-[#D4A338]">Reward: {rewardParts.join(' · ')}</span>
                    </div>
                  </div>

                  {!mission.completed ? (
                    <button
                      type="button"
                      onClick={() => onTravelToTarget(mission.targetLocationId)}
                      className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer ${
                        alreadyHere
                          ? 'bg-[#28303D] text-[#93C5FD] border border-[#60A5FA]/40'
                          : 'bg-[#C82829] hover:bg-[#B02021] text-white'
                      }`}
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      {alreadyHere ? 'In Target Zone' : 'Deploy to Target'}
                    </button>
                  ) : (
                    <span className="text-xs font-mono font-semibold text-[#4ADE80]">
                      COMPLETED
                    </span>
                  )}
                </div>

                <div className="mt-3 w-full h-1.5 bg-[#0E1015] rounded overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      mission.completed ? 'bg-[#4ADE80]' : 'bg-[#D4A338]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
