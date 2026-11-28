import React, { useMemo, useState } from 'react';
import { ControlPlatform, Difficulty } from '../types/game';
import { Shield, Flame, Scale, Factory, Monitor, Smartphone, SlidersHorizontal } from 'lucide-react';

interface TitleScreenProps {
  controlPlatform: ControlPlatform;
  onSelectPlatform: (platform: ControlPlatform) => void;
  onStartGame: (difficulty: Difficulty, platform: ControlPlatform) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  controlPlatform,
  onSelectPlatform,
  onStartGame,
}) => {
  const [difficulty, setDifficulty] = useState<Difficulty>('STANDARD');
  const [bgFailed, setBgFailed] = useState(false);

  const detectedLabel = useMemo(() => {
    if (typeof window === 'undefined') return 'PC';
    const isTouch =
      window.matchMedia('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth < 768;
    return isTouch ? 'Mobile' : 'PC';
  }, []);

  return (
    <div className="min-h-dvh bg-[#121316] text-[#F1EFEA] flex flex-col">
      <div className="relative flex-1 flex items-center justify-center px-3 sm:px-6 py-6 sm:py-12 overflow-hidden">
        {/* Atmospheric Kremlin Situation Room Backdrop */}
        {!bgFailed ? (
          <img
            src="./src/assets/images/kremlin_war_room_1795857648049.jpg"
            alt="Kremlin Situation Room in Moscow"
            referrerPolicy="no-referrer"
            onError={() => setBgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#1B1618] via-[#121316] to-[#0D0E10]" />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#121316] via-[#121316]/75 to-[#121316]/60"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-stretch">
          {/* Left Column: Primary Command Brief */}
          <div className="lg:col-span-7 bg-[#1A1C21]/95 border border-white/10 rounded-lg p-5 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 text-xs text-[#D4A338] font-mono mb-4">
                <span>MOSCOW · 1949</span>
                <span aria-hidden="true">/</span>
                <span>COLD WAR STATECRAFT</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#F3F2EE] leading-[1.08] text-balance mb-4">
                Kremlin Command
              </h1>

              <p className="text-base text-[#C4C1B8] leading-relaxed mb-8 max-w-xl">
                Assume supreme authority as Joseph Stalin inside Moscow’s Kremlin Situation Room.
                Command the Soviet nuclear deterrent, issue state decrees, crush internal conspiracies
                through purges and propaganda, and drive three successive Five-Year Plans to preserve
                absolute control over the USSR.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8 pt-6 border-t border-white/10">
                <div className="flex items-start gap-3">
                  <Flame className="w-5 h-5 text-[#C82829] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-sm font-semibold text-[#F1EFEA]">Nuclear War & Geopolitics</h2>
                    <p className="text-xs text-[#9CA3AF] mt-1 leading-relaxed">
                      Launch atomic strikes from Arzamas-16 to spark wars, break rivals, or deploy the Red Army.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Scale className="w-5 h-5 text-[#D4A338] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-sm font-semibold text-[#F1EFEA]">Laws & State Decrees</h2>
                    <p className="text-xs text-[#9CA3AF] mt-1 leading-relaxed">
                      Sign labor discipline, atomic priority, and censorship acts in the Supreme Soviet.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Shield className="w-5 h-5 text-[#C82829] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-sm font-semibold text-[#F1EFEA]">Purges & Propaganda</h2>
                    <p className="text-xs text-[#9CA3AF] mt-1 leading-relaxed">
                      Monitor Politburo loyalty, purge ambitious rivals, and direct Pravda and Radio Moscow.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Factory className="w-5 h-5 text-[#D4A338] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-sm font-semibold text-[#F1EFEA]">Five-Year Plans</h2>
                    <p className="text-xs text-[#9CA3AF] mt-1 leading-relaxed">
                      Allocate steel, rail, atomic, and grain quotas every quarter or face Politburo crisis.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Platform Controls, Difficulty & Start Action */}
            <div className="pt-6 border-t border-white/10 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <span className="text-xs font-mono text-[#9CA3AF] uppercase tracking-wider">
                  Play On
                </span>
                <div className="grid grid-cols-3 gap-1 p-1 bg-[#121316] border border-white/10 rounded-md w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => onSelectPlatform('PC')}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                      controlPlatform === 'PC'
                        ? 'bg-[#2A2D35] text-white border border-[#D4A338]/50'
                        : 'text-[#9CA3AF] hover:text-white border border-transparent'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5 shrink-0" />
                    PC
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectPlatform('MOBILE')}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                      controlPlatform === 'MOBILE'
                        ? 'bg-[#2A2D35] text-white border border-[#D4A338]/50'
                        : 'text-[#9CA3AF] hover:text-white border border-transparent'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5 shrink-0" />
                    Mobile
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectPlatform('AUTO')}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                      controlPlatform === 'AUTO'
                        ? 'bg-[#2A2D35] text-white border border-[#D4A338]/50'
                        : 'text-[#9CA3AF] hover:text-white border border-transparent'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                    Auto ({detectedLabel})
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 bg-[#121316] border border-white/10 rounded-md">
                  <button
                    type="button"
                    onClick={() => setDifficulty('STANDARD')}
                    className={`flex-1 sm:flex-initial px-3 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      difficulty === 'STANDARD'
                        ? 'bg-[#2A2D35] text-white'
                        : 'text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    Standard 1949
                  </button>
                  <button
                    type="button"
                    onClick={() => setDifficulty('HARDLINE')}
                    className={`flex-1 sm:flex-initial px-3 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      difficulty === 'HARDLINE'
                        ? 'bg-[#C82829] text-white'
                        : 'text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    Hardline Crisis
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onStartGame(difficulty, controlPlatform)}
                  className="px-6 py-3 bg-[#C82829] hover:bg-[#B02021] text-white font-semibold text-sm rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4A338]"
                >
                  Start Game
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Constructivist Marshal Seal & Victory Mandate */}
          <div className="lg:col-span-5 bg-[#1A1C21]/95 border border-white/10 rounded-lg p-5 sm:p-8 flex flex-col justify-between">
            <div>
              {/* Inline SVG Constructivist Marshal Emblem */}
              <div className="flex items-center gap-4 mb-6 pb-6 border-b border-white/10">
                <div className="w-16 h-16 rounded-md bg-[#121316] border border-[#D4A338]/40 flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
                    <circle
                      cx="32"
                      cy="32"
                      r="27"
                      fill="none"
                      stroke="#D4A338"
                      strokeWidth="1.5"
                    />
                    <polygon
                      points="32,10 37.5,24.5 53,25 40.5,34.5 45,49 32,40.5 19,49 23.5,34.5 11,25 26.5,24.5"
                      fill="#C82829"
                      stroke="#D4A338"
                      strokeWidth="1.5"
                    />
                    <circle cx="32" cy="31" r="4.5" fill="#F1EFEA" />
                  </svg>
                </div>
                <div>
                  <div className="text-xs font-mono text-[#D4A338]">GENERALISSIMO DIRECTIVE</div>
                  <div className="font-display text-xl font-bold text-[#F1EFEA] mt-0.5">
                    Joseph V. Stalin
                  </div>
                  <div className="text-xs text-[#9CA3AF] mt-0.5">
                    Chairman of the Council of Ministers
                  </div>
                </div>
              </div>

              <h2 className="font-display text-lg font-semibold text-[#F1EFEA] mb-3">
                Mandate of Absolute Rule
              </h2>
              <ul className="space-y-3 text-sm text-[#C4C1B8]">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-[#D4A338] mt-1">01.</span>
                  <span>
                    Complete all three Five-Year Plans between 1949 and 1963 without dropping below 15% Absolute Control.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-[#D4A338] mt-1">02.</span>
                  <span>
                    Watch Politburo ambition closely. Unchecked rivals can sabotage quotas or launch a Kremlin coup.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-[#D4A338] mt-1">03.</span>
                  <span>
                    Nuclear strikes immediately trigger war and global escalation—use them to break stubborn adversaries, but beware atomic retaliation.
                  </span>
                </li>
              </ul>
            </div>

            <div className="mt-6 pt-5 border-t border-white/10 text-xs text-[#9CA3AF] flex items-center justify-between font-mono tabular-nums">
              <span>STARTING ARSENAL: {difficulty === 'STANDARD' ? '3 WARHEADS' : '2 WARHEADS'}</span>
              <span>TERM: 1949–1963</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
