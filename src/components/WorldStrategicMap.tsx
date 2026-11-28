import React from 'react';
import { MissileStrikeVisual, NationRegion, RegionAlignment } from '../types/game';

interface WorldStrategicMapProps {
  regions: NationRegion[];
  selectedRegionId: string;
  onSelectRegion: (regionId: string) => void;
  activeStrikes: MissileStrikeVisual[];
  missionTargetIds?: string[];
}

const ALIGNMENT_COLOR: Record<RegionAlignment, string> = {
  USSR_CORE: '#C82829',
  EASTERN_BLOC: '#E05A47',
  NEUTRAL: '#9CA3AF',
  WESTERN_ALLIANCE: '#4B7BEC',
  AT_WAR: '#F59E0B',
  NUCLEAR_DEVASTATION: '#7F1D1D',
};

export const WorldStrategicMap: React.FC<WorldStrategicMapProps> = ({
  regions,
  selectedRegionId,
  onSelectRegion,
  activeStrikes,
  missionTargetIds = [],
}) => {
  const moscow = regions.find((r) => r.id === 'moscow');

  return (
    <div className="relative w-full bg-[#101216] border border-white/10 rounded-lg overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 border-b border-white/10 bg-[#17191E]">
        <div className="flex items-center gap-3">
          <h2 className="font-display text-base font-semibold tracking-wide text-[#F1EFEA]">
            Global Strategic Situation Map
          </h2>
          <span className="text-xs text-[#9CA3AF] font-mono">
            {regions.length} GLOBAL THEATERS · ICBM PROJECTION
          </span>
        </div>

        {/* Clean Unboxed Legend */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-[#C4C1B8]">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#C82829] inline-block" />
            USSR Core
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#E05A47] inline-block" />
            Eastern Bloc
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#4B7BEC] inline-block" />
            Western Alliance
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#F59E0B] inline-block" />
            Active War
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#D4A338] inline-block" />
            Mission Target
          </span>
        </div>
      </div>

      <div className="relative w-full aspect-[1000/500] min-h-[220px] sm:min-h-[380px] lg:min-h-[490px]">
        <svg
          viewBox="0 0 1000 500"
          className="w-full h-full block select-none"
          role="img"
          aria-label="Global Cold War Strategic Map centered on Moscow"
        >
          <defs>
            <radialGradient id="moscowGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#C82829" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#C82829" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="radiationGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.45" />
              <stop offset="60%" stopColor="#991B1B" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#7F1D1D" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Deep Ocean Background */}
          <rect x="0" y="0" width="1000" height="500" fill="#0B0E14" />

          {/* Cartographic Latitude / Longitude Grid */}
          <g stroke="rgba(255,255,255,0.045)" strokeWidth="1">
            {[100, 200, 300, 400, 500, 600, 700, 800, 900].map((x) => (
              <line key={`v-${x}`} x1={x} y1="0" x2={x} y2="500" />
            ))}
            {[100, 200, 300, 400].map((y) => (
              <line key={`h-${y}`} x1="0" y1={y} x2="1000" y2={y} />
            ))}
          </g>

          {/* Stylized World Landmasses */}
          <g fill="#1F242E" stroke="#323A49" strokeWidth="1.2">
            {/* North America */}
            <path d="M 65,112 L 228,100 L 295,142 L 268,200 L 235,248 L 195,286 L 145,275 L 110,235 L 75,180 Z" />
            {/* Caribbean / Cuba */}
            <path d="M 192,268 L 226,266 L 230,284 L 195,285 Z" />
            {/* Greenland */}
            <path d="M 305,72 L 365,68 L 372,115 L 322,126 Z" />
            {/* South America */}
            <path d="M 215,320 L 292,344 L 304,415 L 250,472 L 212,425 Z" />
            {/* UK & Ireland */}
            <path d="M 392,162 L 418,158 L 422,196 L 394,200 Z" />
            {/* Continental Europe */}
            <path d="M 412,216 L 442,174 L 498,165 L 538,174 L 538,245 L 495,255 L 445,252 L 412,240 Z" />
            {/* Scandinavia */}
            <path d="M 465,106 L 524,100 L 535,148 L 476,154 Z" />
            {/* Africa */}
            <path d="M 422,280 L 538,274 L 575,322 L 548,430 L 492,456 L 455,375 L 415,330 Z" />
            {/* USSR Heartland & Siberia */}
            <path d="M 520,140 L 620,104 L 772,102 L 902,126 L 918,178 L 855,205 L 775,214 L 690,224 L 620,238 L 536,232 Z" />
            {/* Middle East & Turkey/Iran */}
            <path d="M 535,245 L 635,248 L 652,302 L 585,322 L 545,285 Z" />
            {/* South Asia */}
            <path d="M 658,266 L 732,266 L 714,348 L 670,320 Z" />
            {/* China & Indochina */}
            <path d="M 712,218 L 835,212 L 865,245 L 842,298 L 758,318 L 718,265 Z" />
            {/* Korea */}
            <path d="M 848,236 L 866,236 L 864,264 L 848,262 Z" />
            {/* Japan */}
            <path d="M 885,228 L 908,236 L 902,276 L 882,272 Z" />
            {/* Australia */}
            <path d="M 800,382 L 898,378 L 910,438 L 820,446 Z" />
          </g>

          {/* Subtle Ocean & Continent Cartography Labels */}
          <g fill="rgba(255,255,255,0.14)" fontSize="9" fontFamily="monospace" letterSpacing="2">
            <text x="118" y="138">NORTH AMERICA</text>
            <text x="234" y="446">SOUTH AMERICA</text>
            <text x="452" y="346">AFRICA</text>
            <text x="645" y="142">SOVIET HEARTLAND</text>
            <text x="822" y="396">OCEANIA</text>
            <text x="315" y="290">ATLANTIC OCEAN</text>
            <text x="905" y="342">PACIFIC</text>
          </g>

          {/* Moscow ICBM Range Rings */}
          {moscow && (
            <g fill="none" stroke="rgba(200,40,41,0.16)" strokeWidth="1" strokeDasharray="4 5">
              <circle cx={moscow.x} cy={moscow.y} r="130" />
              <circle cx={moscow.x} cy={moscow.y} r="265" />
              <circle cx={moscow.x} cy={moscow.y} r="410" />
            </g>
          )}

          {/* Strategic Command Vectors radiating from Moscow */}
          {moscow &&
            regions
              .filter((r) => r.id !== 'moscow')
              .map((region) => {
                const isEastern =
                  region.alignment === 'USSR_CORE' || region.alignment === 'EASTERN_BLOC';
                const isWar = region.alignment === 'AT_WAR';
                if (!isEastern && !isWar) return null;
                return (
                  <line
                    key={`vec-${region.id}`}
                    x1={moscow.x}
                    y1={moscow.y}
                    x2={region.x}
                    y2={region.y}
                    stroke={isWar ? '#F59E0B' : 'rgba(200,40,41,0.42)'}
                    strokeWidth={isWar ? 1.8 : 1.05}
                    strokeDasharray={isWar ? '5 4' : '3 3'}
                  />
                );
              })}

          {/* Moscow Radial Glow */}
          {moscow && <circle cx={moscow.x} cy={moscow.y} r="48" fill="url(#moscowGlow)" />}

          {/* Region Interactive Nodes */}
          {regions.map((region) => {
            const isSelected = region.id === selectedRegionId;
            const color = ALIGNMENT_COLOR[region.alignment];
            const isMoscow = region.id === 'moscow';
            const isMissionTarget = missionTargetIds.includes(region.id);

            return (
              <g
                key={region.id}
                transform={`translate(${region.x}, ${region.y})`}
                onClick={() => onSelectRegion(region.id)}
                className="cursor-pointer group"
              >
                {/* Fallout aura if irradiated */}
                {region.radiationLevel > 0 && (
                  <circle cx="0" cy="0" r="24" fill="url(#radiationGlow)" />
                )}

                {/* Active Mission Beacon */}
                {isMissionTarget && (
                  <circle
                    cx="0"
                    cy="0"
                    r="16"
                    fill="none"
                    stroke="#D4A338"
                    strokeWidth="1.6"
                    strokeDasharray="2 2"
                  />
                )}

                {/* Selection ring */}
                {isSelected && (
                  <circle
                    cx="0"
                    cy="0"
                    r={isMoscow ? 16 : 12.5}
                    fill="none"
                    stroke="#F1EFEA"
                    strokeWidth="1.6"
                    strokeDasharray="3 2"
                  />
                )}

                {/* War crosshair */}
                {region.alignment === 'AT_WAR' && (
                  <g stroke="#F59E0B" strokeWidth="1.2">
                    <line x1="-13" y1="0" x2="-7" y2="0" />
                    <line x1="7" y1="0" x2="13" y2="0" />
                    <line x1="0" y1="-13" x2="0" y2="-7" />
                    <line x1="0" y1="7" x2="0" y2="13" />
                  </g>
                )}

                {/* Main Marker */}
                {isMoscow ? (
                  <polygon
                    points="0,-9 2.6,-3 9,-3 3.8,1.2 5.8,7.5 0,3.8 -5.8,7.5 -3.8,1.2 -9,-3 -2.6,-3"
                    fill="#C82829"
                    stroke="#D4A338"
                    strokeWidth="1.4"
                  />
                ) : (
                  <circle
                    cx="0"
                    cy="0"
                    r={isSelected ? 7 : 5.4}
                    fill={color}
                    stroke="#101216"
                    strokeWidth="1.6"
                  />
                )}

                {/* Label */}
                <text
                  x="0"
                  y={isMoscow ? 20 : 16}
                  textAnchor="middle"
                  className="font-sans text-[9px] font-semibold pointer-events-none"
                  fill={isSelected ? '#FFFFFF' : isMissionTarget ? '#FDE68A' : '#C4C1B8'}
                  style={{ textShadow: '0 1px 3px rgba(0,0,0,0.98)' }}
                >
                  {region.capital}
                </text>
              </g>
            );
          })}

          {/* Animated Ballistic Missile Trajectories */}
          {activeStrikes.map((strike) => {
            const midX = (strike.fromX + strike.toX) / 2;
            const midY = Math.min(strike.fromY, strike.toY) - 85;
            const pathD = `M ${strike.fromX} ${strike.fromY} Q ${midX} ${midY} ${strike.toX} ${strike.toY}`;
            return (
              <g key={strike.id}>
                <path
                  d={pathD}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="2.2"
                  strokeDasharray="6 4"
                />
                <circle cx={strike.toX} cy={strike.toY} r="18" fill="#DC2626" opacity="0.55">
                  <animate attributeName="r" from="4" to="34" dur="1.4s" repeatCount="1" />
                  <animate attributeName="opacity" from="0.9" to="0" dur="1.4s" repeatCount="1" />
                </circle>
                <circle cx={strike.toX} cy={strike.toY} r="7" fill="#FDE047" />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
