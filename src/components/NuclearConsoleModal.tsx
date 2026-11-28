import React, { useState } from 'react';
import { NationRegion } from '../types/game';
import { AlertTriangle, KeyRound, X } from 'lucide-react';

interface NuclearConsoleModalProps {
  target: NationRegion;
  availableWarheads: number;
  year: number;
  onConfirmLaunch: () => void;
  onCancel: () => void;
}

export const NuclearConsoleModal: React.FC<NuclearConsoleModalProps> = ({
  target,
  availableWarheads,
  year,
  onConfirmLaunch,
  onCancel,
}) => {
  const [keyOneTurned, setKeyOneTurned] = useState(false);
  const [keyTwoTurned, setKeyTwoTurned] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const canRetaliate = target.hasNuclearArsenal && year >= target.nuclearReadyYear && target.radiationLevel < 60;
  const armed = keyOneTurned && keyTwoTurned && availableWarheads > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nuclear-console-title"
    >
      <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto bg-[#181A20] border border-[#C82829]/50 rounded-lg">
        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3 sm:py-4 border-b border-white/10 bg-[#121316]">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <AlertTriangle className="w-5 h-5 text-[#C82829] shrink-0" />
            <h2 id="nuclear-console-title" className="font-display text-lg sm:text-xl font-bold text-[#F1EFEA] truncate">
              Strategic Nuclear Launch Authorization
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close nuclear launch console"
            className="p-2 text-[#9CA3AF] hover:text-white rounded transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Console Visual */}
          <div className="md:col-span-5 relative bg-[#101114] h-36 md:h-auto md:min-h-[220px]">
            {!imgFailed ? (
              <img
                src="./src/assets/images/nuclear_command_console_1795857649562.jpg"
                alt="Soviet nuclear launch dual-key control panel"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-6 bg-gradient-to-br from-[#231416] to-[#121316]">
                <KeyRound className="w-12 h-12 text-[#C82829]" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#181A20] via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-[#181A20]/80" />
          </div>

          {/* Launch Briefing & Dual-Key Safety */}
          <div className="md:col-span-7 p-4 sm:p-6 space-y-4 sm:space-y-5">
            <div>
              <div className="text-xs font-mono text-[#D4A338] mb-1">
                TARGET DESIGNATION · {target.capital.toUpperCase()}
              </div>
              <div className="font-display text-2xl font-bold text-[#F1EFEA]">
                {target.name}
              </div>
              <p className="text-sm text-[#C4C1B8] mt-2 leading-relaxed">
                Striking {target.name} will immediately initiate full-scale war, devastate enemy military
                capacity, and spike global nuclear tension.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 p-3.5 bg-[#121316] border border-white/10 rounded-md text-xs font-mono tabular-nums">
              <div>
                <div className="text-[#9CA3AF]">WARHEAD COST</div>
                <div className="text-[#F1EFEA] font-semibold mt-0.5">
                  1 WARHEAD ({availableWarheads} READY)
                </div>
              </div>
              <div>
                <div className="text-[#9CA3AF]">RETALIATION RISK</div>
                <div className={`font-semibold mt-0.5 ${canRetaliate ? 'text-[#F59E0B]' : 'text-[#10B981]'}`}>
                  {canRetaliate ? 'HIGH (NUCLEAR ARMED)' : 'LOW (CONVENTIONAL)'}
                </div>
              </div>
            </div>

            {/* Dual-Key Arming Switches */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#C4C1B8]">
                Turn both Kremlin safety keys to arm warhead:
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setKeyOneTurned((v) => !v)}
                  className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    keyOneTurned
                      ? 'bg-[#D4A338]/20 border-[#D4A338] text-[#FDE68A]'
                      : 'bg-[#121316] border-white/15 text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  <KeyRound className="w-4 h-4" />
                  {keyOneTurned ? 'Key 1 Armed' : 'Turn Key 1'}
                </button>
                <button
                  type="button"
                  onClick={() => setKeyTwoTurned((v) => !v)}
                  className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    keyTwoTurned
                      ? 'bg-[#D4A338]/20 border-[#D4A338] text-[#FDE68A]'
                      : 'bg-[#121316] border-white/15 text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  <KeyRound className="w-4 h-4" />
                  {keyTwoTurned ? 'Key 2 Armed' : 'Turn Key 2'}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2.5 text-sm font-medium text-[#C4C1B8] hover:text-white bg-[#24272F] rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!armed}
                onClick={onConfirmLaunch}
                className={`px-5 py-2.5 text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                  armed
                    ? 'bg-[#C82829] hover:bg-[#DC2626] text-white cursor-pointer'
                    : 'bg-[#2C2F38] text-[#6B7280] cursor-not-allowed'
                }`}
              >
                Launch Nuclear Strike
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
