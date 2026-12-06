import React, { useState } from 'react';
import { Warranty } from '../../types';
import { workflowService } from '../../services/workflowService';
import { ShieldCheck, ShieldAlert, Calendar, Clock, AlertTriangle, Save } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface WarrantySectionProps {
  clientId: number;
  projectId?: number;
  warranty: Warranty | null;
  onRefresh: () => void;
}

export const WarrantySection: React.FC<WarrantySectionProps> = ({ clientId, projectId, warranty, onRefresh }) => {
  const [isEditing, setIsEditing] = useState(!warranty);
  const [startDate, setStartDate] = useState(
    warranty?.start_date || new Date().toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState(
    warranty?.end_date ||
      new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [durationMonths, setDurationMonths] = useState(warranty?.duration_months || 12);
  const [conditions, setConditions] = useState(
    warranty?.conditions ||
      'Garantie totale pièces et main-d’œuvre incluant support téléphonique et déplacement sur site sous 24h.'
  );
  const [notes, setNotes] = useState(warranty?.notes || '');
  const [submitting, setSubmitting] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await workflowService.activateWarranty(clientId, {
        start_date: startDate,
        end_date: endDate,
        duration_months: Number(durationMonths) || 12,
        conditions,
        notes,
      }, projectId);
      setIsEditing(false);
      onRefresh();
    } catch (err) {
      console.error(err);
      alert("Erreur lors de l'enregistrement de la garantie.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-[#293029]">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#A3DF02]" />
            Étape 8 : Couverture & Garantie des Travaux
          </h3>
          <p className="text-xs text-zinc-400">
            Suivi contractuel de la garantie, décompte des jours restants et conditions d'intervention
          </p>
        </div>

        {warranty && !isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-zinc-300 hover:text-white bg-[#101411] border border-[#293029]"
          >
            Modifier les dates
          </button>
        )}
      </div>

      {warranty && !isEditing ? (
        <div className="bg-[#101411] border border-[#293029] rounded-xl p-5 space-y-5">
          {/* Status highlight badge & Countdown */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-black/40 border border-[#293029]">
            <div className="flex items-center gap-3">
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center border ${
                  warranty.warranty_status === 'ACTIVE'
                    ? 'bg-emerald-950/60 border-emerald-600 text-emerald-400'
                    : warranty.warranty_status === 'EXPIRING_SOON'
                    ? 'bg-amber-950/60 border-amber-600 text-amber-400 animate-pulse'
                    : 'bg-red-950/60 border-red-600 text-red-400'
                }`}
              >
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-500">
                  Statut de Garantie
                </span>
                <div className="text-base font-bold text-white">
                  {warranty.warranty_status === 'ACTIVE'
                    ? 'GARANTIE ACTIVE'
                    : warranty.warranty_status === 'EXPIRING_SOON'
                    ? 'EXPIRE BIENTÔT'
                    : 'GARANTIE EXPIRÉE'}
                </div>
              </div>
            </div>

            <div className="text-right bg-[#171C18] border border-[#293029] px-4 py-2 rounded-xl">
              <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-500 block">
                Décompte Restant
              </span>
              <span className="text-2xl font-black text-[#A3DF02] font-mono">
                {warranty.remaining_days} <span className="text-xs text-zinc-400 font-normal">jours</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="bg-[#171C18] p-3 rounded-xl border border-[#293029]">
              <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-500 block">
                Date de début
              </span>
              <span className="font-semibold text-white mt-1 block">
                {format(new Date(warranty.start_date), 'dd MMMM yyyy', { locale: fr })}
              </span>
            </div>

            <div className="bg-[#171C18] p-3 rounded-xl border border-[#293029]">
              <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-500 block">
                Date d'échéance
              </span>
              <span className="font-semibold text-white mt-1 block">
                {format(new Date(warranty.end_date), 'dd MMMM yyyy', { locale: fr })}
              </span>
            </div>

            <div className="bg-[#171C18] p-3 rounded-xl border border-[#293029]">
              <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-500 block">
                Durée Contractuelle
              </span>
              <span className="font-semibold text-white mt-1 block">{warranty.duration_months} Mois</span>
            </div>
          </div>

          <div>
            <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-500 block mb-1">
              Conditions & Clause de Garantie
            </span>
            <p className="text-xs text-zinc-300 bg-[#171C18] p-3 rounded-xl border border-[#293029] leading-relaxed">
              {warranty.conditions}
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="bg-[#101411] border border-[#293029] rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Date d'effet (Début)</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-[#171C18] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Date d'expiration</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-[#171C18] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Durée (Mois)</label>
              <input
                type="number"
                value={durationMonths}
                onChange={(e) => setDurationMonths(parseInt(e.target.value) || 12)}
                className="w-full bg-[#171C18] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Conditions de garantie</label>
              <textarea
                rows={3}
                value={conditions}
                onChange={(e) => setConditions(e.target.value)}
                className="w-full bg-[#171C18] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-[#293029]">
            {warranty && (
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-3.5 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-white"
              >
                Annuler
              </button>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202]"
            >
              {submitting ? 'Activation...' : 'Activer / Mettre à jour la Garantie'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

