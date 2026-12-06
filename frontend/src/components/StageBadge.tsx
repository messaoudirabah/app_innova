import React from 'react';

interface StageBadgeProps {
  stage?: string;
  className?: string;
}

export const StageBadge: React.FC<StageBadgeProps> = ({ stage = 'CLIENT', className = '' }) => {
  const getBadgeConfig = (s: string) => {
    switch (s.toUpperCase()) {
      case 'CLIENT':
        return { label: 'Nouveau', bg: 'bg-zinc-800/80 text-zinc-300 border-zinc-700', dot: 'bg-zinc-400' };
      case 'ETUDE':
        return { label: 'En étude', bg: 'bg-cyan-950/60 text-cyan-300 border-cyan-800/60', dot: 'bg-cyan-400' };
      case 'DEVIS':
        return { label: 'Devis envoyé', bg: 'bg-amber-950/60 text-amber-300 border-amber-800/60', dot: 'bg-amber-400' };
      case 'DECISION':
        return { label: 'Décision Devis', bg: 'bg-purple-950/60 text-purple-300 border-purple-800/60', dot: 'bg-purple-400' };
      case 'ATTACHEMENT':
        return { label: 'Attachement', bg: 'bg-blue-950/60 text-blue-300 border-blue-800/60', dot: 'bg-blue-400' };
      case 'DEVIS_FINAL':
        return { label: 'Devis Final', bg: 'bg-indigo-950/60 text-indigo-300 border-indigo-800/60', dot: 'bg-indigo-400' };
      case 'TRAVAUX':
        return { label: 'Travaux en cours', bg: 'bg-orange-950/60 text-orange-300 border-orange-800/60', dot: 'bg-orange-400' };
      case 'GARANTIE':
        return { label: 'Sous Garantie', bg: 'bg-lime-950/60 text-[#A3DF02] border-[#A3DF02]/40', dot: 'bg-[#A3DF02]' };
      case 'MAINTENANCE':
        return { label: 'Maintenance / SAV', bg: 'bg-emerald-950/60 text-emerald-300 border-emerald-800/60', dot: 'bg-emerald-400' };
      case 'TERMINE':
        return { label: 'Terminé', bg: 'bg-green-950/60 text-green-300 border-green-800/60', dot: 'bg-green-400' };
      case 'REFUSE':
        return { label: 'Devis Refusé', bg: 'bg-red-950/60 text-red-300 border-red-800/60', dot: 'bg-red-400' };
      default:
        return { label: s, bg: 'bg-zinc-800 text-zinc-300 border-zinc-700', dot: 'bg-zinc-400' };
    }
  };

  const config = getBadgeConfig(stage);

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${config.bg} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot} animate-pulse`} />
      {config.label}
    </span>
  );
};

