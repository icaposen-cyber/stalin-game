import React from 'react';
import { GulagInmate } from '../types/game';
import { MapPin, Pickaxe, ShieldAlert } from 'lucide-react';

interface GulagViewProps {
  inmates: GulagInmate[];
  onVisitGulag3D: () => void;
}

export const GulagView: React.FC<GulagViewProps> = ({ inmates, onVisitGulag3D }) => {
  const quarterlyOutputBonus = inmates.length * 6;
  const quarterlyResourceBonus = inmates.length * 4;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#D4A338] mb-1">
            <span>MAIN ADMINISTRATION OF CAMPS · KOLYMA</span>
            <span aria-hidden="true">/</span>
            <span className="tabular-nums">{inmates.length} DETAINEES</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-[#F1EFEA]">
            Siberian Gulag Labor System
          </h2>
          <p className="text-sm text-[#9CA3AF] mt-1">
            Dissidents, saboteurs, purged officials, and foreign prisoners deported from the open world extract timber, coal, and uranium for the Five-Year Plan.
          </p>
        </div>

        <button
          type="button"
          onClick={onVisitGulag3D}
          className="px-4 py-2.5 bg-[#C82829] hover:bg-[#B02021] text-white text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 cursor-pointer"
        >
          <MapPin className="w-4 h-4" />
          Inspect Kolyma Camp in 3D
        </button>
      </div>

      {/* Summary Output Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-[#17191E] border border-white/10 rounded-lg">
          <div className="text-xs font-mono text-[#9CA3AF]">TOTAL PRISONERS</div>
          <div className="font-display text-2xl font-bold text-[#F1EFEA] mt-1 tabular-nums">
            {inmates.length}
          </div>
        </div>
        <div className="p-4 bg-[#17191E] border border-white/10 rounded-lg">
          <div className="text-xs font-mono text-[#9CA3AF]">QUARTERLY PLAN LABOR</div>
          <div className="font-display text-2xl font-bold text-[#D4A338] mt-1 tabular-nums">
            +{quarterlyOutputBonus} Units / qtr
          </div>
        </div>
        <div className="p-4 bg-[#17191E] border border-white/10 rounded-lg">
          <div className="text-xs font-mono text-[#9CA3AF]">EXTRACTED RESOURCES</div>
          <div className="font-display text-2xl font-bold text-[#10B981] mt-1 tabular-nums">
            +{quarterlyResourceBonus} Resources / qtr
          </div>
        </div>
      </div>

      {/* Prisoner Manifest */}
      <div className="bg-[#17191E] border border-white/10 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-[#F1EFEA] flex items-center gap-2">
            <Pickaxe className="w-4 h-4 text-[#D4A338]" />
            Kolyma Detainee Manifest
          </h3>
          <span className="text-xs font-mono text-[#9CA3AF]">
            TRAVEL TO COUNTRIES TO DEPORT MORE TARGETS
          </span>
        </div>

        {inmates.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#9CA3AF]">
            No prisoners currently assigned to Kolyma. Step outside Moscow and arrest suspects in the open world.
          </div>
        ) : (
          <div className="divide-y divide-white/5 max-h-80 overflow-y-auto">
            {inmates.map((inmate) => (
              <div
                key={inmate.id}
                className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div>
                  <div className="font-semibold text-[#F1EFEA]">{inmate.name}</div>
                  <div className="text-xs text-[#9CA3AF]">{inmate.title}</div>
                </div>
                <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-[#C4C1B8]">
                  <span>Origin: {inmate.origin}</span>
                  <span className="text-[#D4A338]">{inmate.quarterSent}</span>
                  <span className="flex items-center gap-1 text-[#9CA3AF]">
                    <ShieldAlert className="w-3.5 h-3.5 text-[#C82829]" />
                    Hard Labor
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
