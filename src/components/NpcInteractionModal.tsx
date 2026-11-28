import React from 'react';
import { WorldNPC } from '../types/game';
import { ShieldAlert, Coins, X } from 'lucide-react';

interface NpcInteractionModalProps {
  npc: WorldNPC;
  locationName: string;
  onSendToGulag: (npcId: string) => void;
  onExtractTribute: (npcId: string) => void;
  onClose: () => void;
}

export const NpcInteractionModal: React.FC<NpcInteractionModalProps> = ({
  npc,
  locationName,
  onSendToGulag,
  onExtractTribute,
  onClose,
}) => {
  const isForeignHighProfile = npc.role === 'Diplomat' || npc.role === 'Officer';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto bg-[#17191E] border border-[#D4A338]/40 rounded-lg p-4 sm:p-6 space-y-4 sm:space-y-5">
        <div className="flex items-start justify-between gap-3 pb-3 sm:pb-4 border-b border-white/10">
          <div>
            <div className="text-xs font-mono text-[#D4A338]">
              {locationName.toUpperCase()} · {npc.role.toUpperCase()}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F1EFEA] mt-0.5">
              {npc.name}
            </h2>
            <div className="text-xs text-[#9CA3AF]">{npc.title}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close interaction"
            className="p-2.5 text-[#9CA3AF] hover:text-white rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <blockquote className="p-3.5 bg-[#121316] border border-white/10 rounded-md text-sm text-[#D1CFC7] italic leading-relaxed">
          “{npc.dialogue}”
        </blockquote>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => onSendToGulag(npc.id)}
            className="w-full py-3 px-4 bg-[#C82829] hover:bg-[#B02021] text-white text-sm font-semibold rounded-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4" />
            Send to Siberian Gulag
          </button>
          <div className="text-[11px] font-mono text-[#9CA3AF] text-center">
            +6 Plan Output/qtr · +5% Control · +10 Capital · {isForeignHighProfile ? '+10 Global Tension' : '-3% Morale'}
          </div>

          <button
            type="button"
            onClick={() => onExtractTribute(npc.id)}
            className="w-full py-2.5 px-4 bg-[#242832] hover:bg-[#2F3442] text-[#F1EFEA] text-xs font-semibold border border-white/10 rounded-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Coins className="w-4 h-4 text-[#D4A338]" />
            Demand Quota & State Tribute (+20 Resources, +20 Plan)
          </button>
        </div>
      </div>
    </div>
  );
};
