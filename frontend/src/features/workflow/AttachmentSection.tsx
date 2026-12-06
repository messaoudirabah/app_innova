import React, { useState } from 'react';
import { AttachmentRecord } from '../../types';
import { workflowService } from '../../services/workflowService';
import { FileCheck, Plus, CheckCircle2, ShieldAlert } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface AttachmentSectionProps {
  clientId: number;
  projectId?: number;
  attachment: AttachmentRecord | null;
  onRefresh: () => void;
}

export const AttachmentSection: React.FC<AttachmentSectionProps> = ({ clientId, projectId, attachment, onRefresh }) => {
  const [isEditing, setIsEditing] = useState(!attachment);
  const [description, setDescription] = useState(attachment?.description || "Attachement officiel des travaux validé par le client.");
  const [amount, setAmount] = useState<number | ''>(attachment?.amount || '');
  const [notes, setNotes] = useState(attachment?.notes || '');
  const [submitting, setSubmitting] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await workflowService.createAttachment(clientId, {
        description,
        amount: Number(amount) || 0,
        notes,
      }, projectId);
      setIsEditing(false);
      onRefresh();
    } catch (err) {
      console.error(err);
      alert("Erreur lors de l'enregistrement de l'attachement.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-[#293029]">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <FileCheck className="w-4 h-4 text-[#A3DF02]" />
            Étape 5 : Attachement & Engagement des Travaux
          </h3>
          <p className="text-xs text-zinc-400">
            Enregistrement formel de l'attachement préalable à l'exécution et au devis final
          </p>
        </div>
      </div>

      {attachment ? (
        <div className="bg-[#101411] border border-[#293029] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-xs font-bold text-[#A3DF02] bg-[#A3DF02]/10 px-2 py-0.5 rounded border border-[#A3DF02]/30">
                {attachment.attachment_number}
              </span>
              <span className="text-xs font-semibold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
                Attachement Validé
              </span>
            </div>
            <span className="text-[10px] text-zinc-500 font-mono">
              Créé le {format(new Date(attachment.created_at), 'dd/MM/yyyy', { locale: fr })}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-500 block">Description</span>
              <p className="text-zinc-200 mt-0.5">{attachment.description || 'Attachement standard.'}</p>
            </div>
            <div>
              <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-500 block">Montant Engagé</span>
              <p className="text-sm font-bold text-white mt-0.5">
                {attachment.amount.toLocaleString('fr-FR')} DZD
              </p>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleCreate} className="bg-[#101411] border border-[#293029] rounded-xl p-5 space-y-4">
          <div className="p-3 rounded-lg bg-blue-950/40 border border-blue-900/60 text-xs text-blue-300">
            Une fois le devis accepté, l'établissement de l'attachement permet de formaliser l'engagement des travaux et de faire progresser le dossier.
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Désignation / Description de l'attachement</label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-[#171C18] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Montant de l'attachement (DZD)</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value === '' ? '' : parseFloat(e.target.value))}
              placeholder="Montant validé"
              className="w-full bg-[#171C18] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Notes & Références</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Numéro de bon de commande client, accord écrit..."
              className="w-full bg-[#171C18] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
            />
          </div>

          <div className="flex justify-end pt-3 border-t border-[#293029]">
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202]"
            >
              {submitting ? 'Validation...' : "Valider l'Attachement"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

