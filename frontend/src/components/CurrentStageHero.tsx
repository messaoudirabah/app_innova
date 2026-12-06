import React from 'react';
import { WorkflowOverview } from '../types';
import { Clock, User as UserIcon, ArrowRight, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface CurrentStageHeroProps {
  workflow: WorkflowOverview;
  onQuickAction?: () => void;
}

export const CurrentStageHero: React.FC<CurrentStageHeroProps> = ({ workflow, onQuickAction }) => {
  const deadlineDate = workflow.deadline ? new Date(workflow.deadline) : null;
  const isOverdue = workflow.is_overdue;

  return (
    <div className="relative overflow-hidden rounded-xl border border-[#293029] bg-gradient-to-r from-[#171C18] via-[#151a16] to-[#121613] p-5 shadow-lg">
      {/* Decorative accent bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#A3DF02] via-emerald-400 to-transparent" />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left: Client & Current Stage Info */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-mono font-semibold text-[#A3DF02] bg-[#A3DF02]/10 px-2 py-0.5 rounded border border-[#A3DF02]/30">
              {workflow.client_code}
            </span>
            <h2 className="text-lg font-bold text-white tracking-tight">{workflow.company_name}</h2>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-300 pt-1">
            <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1 rounded-md border border-zinc-800">
              <span className="text-zinc-500 font-medium">ÉTAPE ACTUELLE :</span>
              <span className="font-bold text-[#A3DF02] uppercase tracking-wide">{workflow.current_stage_label}</span>
            </div>

            <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1 rounded-md border border-zinc-800">
              <UserIcon className="w-3.5 h-3.5 text-zinc-400" />
              <span className="text-zinc-500 font-medium">RESPONSABLE :</span>
              <span className="font-semibold text-zinc-200">{workflow.responsible_user_name || 'Non assigné'}</span>
            </div>

            {deadlineDate && (
              <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1 rounded-md border border-zinc-800">
                <Clock className="w-3.5 h-3.5 text-zinc-400" />
                <span className="text-zinc-500 font-medium">ÉCHÉANCE :</span>
                <span className="font-semibold text-zinc-200">
                  {format(deadlineDate, 'dd/MM/yyyy', { locale: fr })}
                </span>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              {isOverdue ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-400 bg-red-950/60 px-2 py-0.5 rounded border border-red-800/80 animate-pulse">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  En retard
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-800/60">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Dans les délais
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Next Action Box */}
        <div className="flex items-center gap-3 bg-black/60 p-3 rounded-lg border border-[#293029] min-w-[280px]">
          <div className="p-2 rounded-md bg-[#A3DF02]/10 border border-[#A3DF02]/20 text-[#A3DF02]">
            <ArrowRight className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Action Requise</span>
            <p className="text-xs font-semibold text-zinc-100 leading-snug">{workflow.next_action_required}</p>
          </div>
          {onQuickAction && (
            <button
              onClick={onQuickAction}
              className="px-3 py-1.5 text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202] rounded transition-colors shadow-sm"
            >
              Agir
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

