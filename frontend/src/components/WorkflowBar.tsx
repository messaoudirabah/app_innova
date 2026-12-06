import React from 'react';
import { StageProgressItem } from '../types';
import { Check, X } from 'lucide-react';

interface WorkflowBarProps {
  stages: StageProgressItem[];
  currentStage: string;
}

export const WorkflowBar: React.FC<WorkflowBarProps> = ({ stages }) => {
  return (
    <div className="w-full overflow-x-auto py-3">
      <div className="flex items-center min-w-[780px] justify-between px-2">
        {stages.map((st, idx) => {
          const isCompleted = st.state === 'COMPLETED';
          const isCurrent = st.state === 'CURRENT';
          const isRefused = st.state === 'REFUSED';

          return (
            <React.Fragment key={st.stage_key}>
              {/* Stage Step Node */}
              <div className="flex flex-col items-center group relative cursor-default">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all duration-200 border ${
                    isCurrent
                      ? 'bg-[#A3DF02] text-black border-[#A3DF02] shadow-[0_0_14px_rgba(163,223,2,0.45)] ring-4 ring-[#A3DF02]/20'
                      : isCompleted
                      ? 'bg-emerald-600/30 text-emerald-400 border-emerald-500'
                      : isRefused
                      ? 'bg-red-500/20 text-red-400 border-red-500 ring-2 ring-red-500/30'
                      : 'bg-zinc-900 text-zinc-500 border-zinc-800'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-4 h-4 text-emerald-400 stroke-[2.5]" />
                  ) : isRefused ? (
                    <X className="w-4 h-4 text-red-400 stroke-[2.5]" />
                  ) : isCurrent ? (
                    <span className="w-2.5 h-2.5 rounded-full bg-black" />
                  ) : (
                    <span>○</span>
                  )}
                </div>

                {/* Stage Label */}
                <span
                  className={`mt-2 text-[11px] font-medium tracking-tight text-center max-w-[70px] leading-tight ${
                    isCurrent
                      ? 'text-[#A3DF02] font-semibold'
                      : isCompleted
                      ? 'text-zinc-300'
                      : isRefused
                      ? 'text-red-400 font-semibold'
                      : 'text-zinc-500'
                  }`}
                >
                  {st.stage_label}
                </span>
              </div>

              {/* Connecting line */}
              {idx < stages.length - 1 && (
                <div
                  className={`flex-1 h-0.5 mx-1 transition-all ${
                    stages[idx + 1].state === 'COMPLETED' || stages[idx + 1].state === 'CURRENT'
                      ? 'bg-emerald-500/60'
                      : isCurrent
                      ? 'bg-gradient-to-r from-[#A3DF02] to-zinc-800'
                      : 'bg-zinc-800'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

