import React from 'react';
import { GameState } from '../types/game';
import { RotateCcw, Crown, Skull } from 'lucide-react';

interface GameOverModalProps {
  gameState: GameState;
  onPlayAgain: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({ gameState, onPlayAgain }) => {
  return (
    <div className="min-h-dvh bg-[#121316] text-[#F1EFEA] flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-xl bg-[#181A20] border border-white/15 rounded-lg p-5 sm:p-8 space-y-5 sm:space-y-6">
        <div className="flex items-center gap-4 pb-5 border-b border-white/10">
          {gameState.victory ? (
            <Crown className="w-9 h-9 text-[#D4A338] shrink-0" />
          ) : (
            <Skull className="w-9 h-9 text-[#C82829] shrink-0" />
          )}
          <div>
            <div className="text-xs font-mono text-[#D4A338]">
              FINAL ARCHIVAL RECORD · {gameState.year} Q{gameState.quarter}
            </div>
            <h1 className="font-display text-3xl font-bold text-[#F1EFEA]">
              {gameState.victory ? 'Absolute Soviet Hegemony' : 'Authority Collapsed'}
            </h1>
          </div>
        </div>

        <p className="text-sm text-[#C4C1B8] leading-relaxed">{gameState.gameOverReason}</p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 bg-[#121316] border border-white/10 rounded-md text-xs font-mono tabular-nums">
          <div>
            <div className="text-[#9CA3AF]">PLANS COMPLETED</div>
            <div className="text-base font-semibold text-[#F1EFEA] mt-0.5">
              {gameState.completedPlans} / 3
            </div>
          </div>
          <div>
            <div className="text-[#9CA3AF]">ABSOLUTE CONTROL</div>
            <div className="text-base font-semibold text-[#F1EFEA] mt-0.5">
              {gameState.absoluteControl}%
            </div>
          </div>
          <div>
            <div className="text-[#9CA3AF]">NUKES LAUNCHED</div>
            <div className="text-base font-semibold text-[#C82829] mt-0.5">
              {gameState.nukesLaunched}
            </div>
          </div>
          <div>
            <div className="text-[#9CA3AF]">WARS STARTED</div>
            <div className="text-base font-semibold text-[#F59E0B] mt-0.5">
              {gameState.warsStarted}
            </div>
          </div>
          <div>
            <div className="text-[#9CA3AF]">PURGES EXECUTED</div>
            <div className="text-base font-semibold text-[#F1EFEA] mt-0.5">
              {gameState.purgesExecuted}
            </div>
          </div>
          <div>
            <div className="text-[#9CA3AF]">NUCLEAR ARSENAL</div>
            <div className="text-base font-semibold text-[#F1EFEA] mt-0.5">
              {gameState.nuclearWarheads} Warheads
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onPlayAgain}
          className="w-full py-3 px-5 bg-[#C82829] hover:bg-[#B02021] text-white text-sm font-semibold rounded-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Play Again
        </button>
      </div>
    </div>
  );
};
