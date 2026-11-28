import React from 'react';
import { NationRegion, WorldNPC } from '../types/game';
import { Plane, Train, Building2, Pickaxe, X } from 'lucide-react';

interface TravelModalProps {
  currentLocationId: string;
  regions: NationRegion[];
  worldNpcs: WorldNPC[];
  onTravel: (locationId: string) => void;
  onClose: () => void;
}

export const TravelModal: React.FC<TravelModalProps> = ({
  currentLocationId,
  regions,
  worldNpcs,
  onTravel,
  onClose,
}) => {
  const getNpcCount = (locId: string) =>
    worldNpcs.filter((n) => n.locationId === locId && !n.sentToGulag).length;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="travel-modal-title"
    >
      <div className="w-full max-w-4xl max-h-[92dvh] sm:max-h-[86vh] bg-[#16181E] border border-white/15 rounded-lg flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-white/10 bg-[#121316]">
          <div className="min-w-0 pr-2">
            <div className="text-[11px] sm:text-xs font-mono text-[#D4A338] truncate">
              STATE CONVOY & DIPLOMATIC TRANSPORT
            </div>
            <h2 id="travel-modal-title" className="font-display text-lg sm:text-2xl font-bold text-[#F1EFEA]">
              Travel Open-World Locations & Countries
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close travel menu"
            className="p-2.5 text-[#9CA3AF] hover:text-white rounded transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 sm:p-6 space-y-5 sm:space-y-6">
          {/* Domestic Hubs */}
          <div>
            <div className="text-xs font-mono text-[#9CA3AF] mb-3">
              MOSCOW & SOVIET UNION TERRITORIES
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => onTravel('office')}
                className={`p-4 text-left rounded-md border transition-colors cursor-pointer ${
                  currentLocationId === 'office'
                    ? 'bg-[#252832] border-[#D4A338]'
                    : 'bg-[#121316] hover:bg-[#1D2028] border-white/10'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono text-[#D4A338]">
                  <span className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5" />
                    5-ROOM PALACE
                  </span>
                  {currentLocationId === 'office' && <span>HERE</span>}
                </div>
                <div className="font-display text-lg font-semibold text-[#F1EFEA] mt-1">
                  Kremlin Palace Wing
                </div>
                <div className="text-xs text-[#9CA3AF] mt-1">
                  Command study, War Map Rotunda, Supreme Soviet Hall, Gosplan Gallery & Foyer.
                </div>
              </button>

              <button
                type="button"
                onClick={() => onTravel('bunker')}
                className={`p-4 text-left rounded-md border transition-colors cursor-pointer ${
                  currentLocationId === 'bunker'
                    ? 'bg-[#252832] border-[#C82829]'
                    : 'bg-[#121316] hover:bg-[#1D2028] border-white/10'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono text-[#FCA5A5]">
                  <span className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5" />
                    DEEP SUBTERRANEAN
                  </span>
                  <span>{currentLocationId === 'bunker' ? 'HERE' : `${getNpcCount('bunker')} NPCs`}</span>
                </div>
                <div className="font-display text-lg font-semibold text-[#F1EFEA] mt-1">
                  Nuclear Bunker (Object-42)
                </div>
                <div className="text-xs text-[#9CA3AF] mt-1">
                  5-room atomic bunker with ICBM Launch Hall, 20m Missile Silo, War Cabinet & Reactor Vault.
                </div>
              </button>

              <button
                type="button"
                onClick={() => onTravel('gulag')}
                className={`p-4 text-left rounded-md border transition-colors cursor-pointer ${
                  currentLocationId === 'gulag'
                    ? 'bg-[#252832] border-[#D4A338]'
                    : 'bg-[#121316] hover:bg-[#1D2028] border-white/10'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono text-[#D4A338]">
                  <span className="flex items-center gap-1.5">
                    <Pickaxe className="w-3.5 h-3.5" />
                    SIBERIA
                  </span>
                  {currentLocationId === 'gulag' && <span>HERE</span>}
                </div>
                <div className="font-display text-lg font-semibold text-[#F1EFEA] mt-1">
                  Kolyma Gulag Camp
                </div>
                <div className="text-xs text-[#9CA3AF] mt-1">
                  Inspect deported prisoners extracting coal and timber in the snow.
                </div>
              </button>

              {regions
                .filter((r) => r.alignment === 'USSR_CORE')
                .map((r) => {
                  const here = currentLocationId === r.id;
                  const npcCount = getNpcCount(r.id);
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onTravel(r.id)}
                      className={`p-4 text-left rounded-md border transition-colors cursor-pointer ${
                        here
                          ? 'bg-[#252832] border-[#D4A338]'
                          : 'bg-[#121316] hover:bg-[#1D2028] border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-mono text-[#D4A338]">
                        <span className="flex items-center gap-1.5">
                          <Train className="w-3.5 h-3.5" />
                          {r.capital.toUpperCase()}
                        </span>
                        <span>{here ? 'HERE' : `${npcCount} NPCs`}</span>
                      </div>
                      <div className="font-display text-lg font-semibold text-[#F1EFEA] mt-1">
                        {r.id === 'moscow' ? 'Red Square, Moscow' : r.name}
                      </div>
                      <div className="text-xs text-[#9CA3AF] mt-1 line-clamp-2">
                        {r.description}
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Foreign Countries */}
          <div>
            <div className="text-xs font-mono text-[#9CA3AF] mb-3">
              FOREIGN CAPITALS & COLD WAR FLASHPOINTS
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {regions
                .filter((r) => r.alignment !== 'USSR_CORE')
                .map((r) => {
                  const here = currentLocationId === r.id;
                  const npcCount = getNpcCount(r.id);
                  const isIrradiated = r.radiationLevel >= 50 || r.alignment === 'NUCLEAR_DEVASTATION';
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onTravel(r.id)}
                      className={`p-4 text-left rounded-md border transition-colors cursor-pointer ${
                        here
                          ? 'bg-[#252832] border-[#D4A338]'
                          : 'bg-[#121316] hover:bg-[#1D2028] border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span
                          className={`flex items-center gap-1.5 ${
                            isIrradiated
                              ? 'text-[#F59E0B]'
                              : r.alignment === 'EASTERN_BLOC'
                                ? 'text-[#E05A47]'
                                : r.alignment === 'AT_WAR'
                                  ? 'text-[#F59E0B]'
                                  : 'text-[#60A5FA]'
                          }`}
                        >
                          <Plane className="w-3.5 h-3.5" />
                          {r.capital.toUpperCase()}
                        </span>
                        <span className="text-[#9CA3AF]">
                          {here ? 'HERE' : isIrradiated ? 'IRRADIATED' : `${npcCount} NPCs`}
                        </span>
                      </div>
                      <div className="font-display text-lg font-semibold text-[#F1EFEA] mt-1">
                        {r.name}
                      </div>
                      <div className="text-xs text-[#9CA3AF] mt-1">
                        {r.blocLabel} · Military {r.militaryStrength}%
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
