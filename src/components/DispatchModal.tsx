import React from 'react';
import { DispatchChoice, DispatchEvent, PlanEvaluationResult } from '../types/game';
import { FileText, Award, AlertOctagon } from 'lucide-react';

interface DispatchModalProps {
  dispatch: DispatchEvent | null;
  planEvaluation: PlanEvaluationResult | null;
  onSelectChoice: (choice: DispatchChoice) => void;
  onAcknowledgePlan: () => void;
}

export const DispatchModal: React.FC<DispatchModalProps> = ({
  dispatch,
  planEvaluation,
  onSelectChoice,
  onAcknowledgePlan,
}) => {
  if (planEvaluation) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/80"
        role="dialog"
        aria-modal="true"
      >
        <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto bg-[#181A20] border border-white/15 rounded-lg p-4 sm:p-6 space-y-4 sm:space-y-5">
          <div className="flex items-center gap-3">
            {planEvaluation.succeeded ? (
              <Award className="w-7 h-7 text-[#D4A338] shrink-0" />
            ) : (
              <AlertOctagon className="w-7 h-7 text-[#C82829] shrink-0" />
            )}
            <div>
              <div className="text-xs font-mono text-[#D4A338]">
                GOSPLAN FINAL AUDIT · PLAN {planEvaluation.planNumber}
              </div>
              <h2 className="font-display text-2xl font-bold text-[#F1EFEA]">
                {planEvaluation.succeeded
                  ? 'Five-Year Plan Fulfilled'
                  : 'Five-Year Plan Quota Missed'}
              </h2>
            </div>
          </div>

          <p className="text-sm text-[#C4C1B8] leading-relaxed">{planEvaluation.summary}</p>

          <div className="grid grid-cols-3 gap-3 p-3.5 bg-[#121316] border border-white/10 rounded-md text-xs font-mono tabular-nums">
            <div>
              <div className="text-[#9CA3AF]">ACHIEVED</div>
              <div className="text-[#F1EFEA] font-semibold mt-0.5">{planEvaluation.achieved}</div>
            </div>
            <div>
              <div className="text-[#9CA3AF]">TARGET</div>
              <div className="text-[#F1EFEA] font-semibold mt-0.5">{planEvaluation.target}</div>
            </div>
            <div>
              <div className="text-[#9CA3AF]">CONTROL IMPACT</div>
              <div
                className={`font-semibold mt-0.5 ${
                  planEvaluation.controlDelta >= 0 ? 'text-[#10B981]' : 'text-[#C82829]'
                }`}
              >
                {planEvaluation.controlDelta >= 0
                  ? `+${planEvaluation.controlDelta}%`
                  : `${planEvaluation.controlDelta}%`}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onAcknowledgePlan}
            className="w-full py-2.5 px-4 bg-[#C82829] hover:bg-[#B02021] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
          >
            Continue to Next Directive
          </button>
        </div>
      </div>
    );
  }

  if (!dispatch) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/80"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-xl max-h-[92dvh] overflow-y-auto bg-[#181A20] border border-white/15 rounded-lg p-4 sm:p-6 space-y-4 sm:space-y-5">
        <div className="flex items-start gap-3 pb-4 border-b border-white/10">
          <FileText className="w-6 h-6 text-[#D4A338] shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-mono text-[#D4A338]">{dispatch.source}</div>
            <h2 className="font-display text-2xl font-bold text-[#F1EFEA] mt-0.5">
              {dispatch.title}
            </h2>
          </div>
        </div>

        <p className="text-sm text-[#C4C1B8] leading-relaxed">{dispatch.body}</p>

        <div className="space-y-3 pt-2">
          {dispatch.choices.map((choice, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectChoice(choice)}
              className="w-full text-left p-4 bg-[#121316] hover:bg-[#20232B] border border-white/10 hover:border-[#D4A338]/60 rounded-md transition-colors cursor-pointer"
            >
              <div className="text-sm font-semibold text-[#F1EFEA]">{choice.label}</div>
              <div className="text-xs font-mono text-[#D4A338] mt-1 tabular-nums">
                {choice.summary}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
