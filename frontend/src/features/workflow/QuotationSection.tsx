import React, { useState } from 'react';
import { Quotation } from '../../types';
import { workflowService } from '../../services/workflowService';
import { documentService } from '../../services/documentService';
import { api } from '../../services/api';
import {
  FileText,
  Plus,
  CheckCircle,
  XCircle,
  X,
  DollarSign,
  Upload,
  Pencil,
  Trash2,
  Download,
  AlertCircle
} from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface QuotationSectionProps {
  clientId: number;
  projectId?: number;
  quotations: Quotation[];
  onRefresh: () => void;
}

const REFUSAL_REASONS = [
  'Prix trop élevé',
  'Client a choisi un concurrent',
  'Projet annulé',
  'Budget insuffisant',
  'Client non disponible',
  'Modification du besoin technique',
  'Autre motif personnalisé'
];

export const QuotationSection: React.FC<QuotationSectionProps> = ({ clientId, projectId, quotations, onRefresh }) => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingQuotation, setEditingQuotation] = useState<Quotation | null>(null);
  const [showDecisionModal, setShowDecisionModal] = useState<Quotation | null>(null);
  const [decisionType, setDecisionType] = useState<'ACCEPTE' | 'REFUSE'>('ACCEPTE');
  const [refusalReason, setRefusalReason] = useState(REFUSAL_REASONS[0]);
  const [customReason, setCustomReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // New / Edit quotation form state
  const [amount, setAmount] = useState<number | ''>('');
  const [notes, setNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const openCreateModal = () => {
    setEditingQuotation(null);
    setAmount('');
    setNotes('');
    setSelectedFile(null);
    setShowCreateModal(true);
  };

  const openEditModal = (q: Quotation) => {
    setEditingQuotation(q);
    setAmount(q.amount);
    setNotes(q.notes || '');
    setSelectedFile(null);
    setShowCreateModal(true);
  };

  const handleCreateOrUpdateQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) {
      alert('Veuillez saisir un montant valide.');
      return;
    }
    setSubmitting(true);
    try {
      let documentUrl = editingQuotation?.document_url || undefined;
      if (selectedFile) {
        const uploaded = await documentService.uploadDocument(clientId, selectedFile, 'DEVIS', projectId);
        documentUrl = uploaded.download_url;
      }

      if (editingQuotation) {
        await workflowService.updateQuotation(editingQuotation.id, {
          amount: Number(amount),
          notes: notes.trim(),
          document_url: documentUrl,
          currency: 'DZD',
        });
      } else {
        await workflowService.createQuotation(clientId, {
          amount: Number(amount),
          notes: notes.trim(),
          document_url: documentUrl,
          currency: 'DZD',
        }, projectId);
      }
      setShowCreateModal(false);
      setEditingQuotation(null);
      setAmount('');
      setNotes('');
      setSelectedFile(null);
      onRefresh();
    } catch (err) {
      console.error(err);
      alert("Erreur lors de l'enregistrement du devis.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteQuotation = async (q: Quotation) => {
    if (!window.confirm(`Supprimer le devis ${q.quotation_number} ?`)) return;
    try {
      await workflowService.deleteQuotation(q.id);
      onRefresh();
    } catch (err) {
      console.error(err);
      alert('Erreur lors de la suppression du devis.');
    }
  };

  const handleRecordDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showDecisionModal) return;

    if (decisionType === 'REFUSE' && !refusalReason) {
      alert('Le motif de refus est obligatoire.');
      return;
    }

    setSubmitting(true);
    try {
      await workflowService.recordQuotationDecision(
        showDecisionModal.id,
        decisionType,
        decisionType === 'REFUSE' ? refusalReason : undefined,
        decisionType === 'REFUSE' ? customReason : undefined
      );
      setShowDecisionModal(null);
      onRefresh();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Erreur lors de l’enregistrement de la décision.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-[#293029]">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-[#A3DF02]" />
            Chiffrage, Devis & Décisions Client ({quotations.length})
          </h3>
          <p className="text-xs text-zinc-400">
            Historique des propositions commerciales, versions successives et validation client
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202] flex items-center gap-1.5 shadow-md shadow-[#A3DF02]/20 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Nouveau Devis
        </button>
      </div>

      {/* Quotations List */}
      {quotations.length === 0 ? (
        <div className="bg-[#101411] border border-[#293029] rounded-xl p-8 text-center space-y-2">
          <FileText className="w-8 h-8 text-zinc-600 mx-auto" />
          <p className="text-xs text-zinc-400">Aucun devis créé pour ce dossier.</p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="text-xs text-[#A3DF02] font-semibold hover:underline"
          >
            Créer la proposition initiale (v1)
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {quotations.map((q) => {
            const isAccepted = q.status === 'ACCEPTE';
            const isRefused = q.status === 'REFUSE';
            const isPending = q.status === 'EN_ATTENTE';

            return (
              <div
                key={q.id}
                className="bg-[#101411] border border-[#293029] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                {/* Quotation info */}
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#A3DF02] bg-[#A3DF02]/10 px-2 py-0.5 rounded border border-[#A3DF02]/30">
                      {q.quotation_number}
                    </span>
                    <span className="text-xs font-semibold text-zinc-400">Version {q.version}</span>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                        isAccepted
                          ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800'
                          : isRefused
                          ? 'bg-red-950/60 text-red-400 border-red-800'
                          : 'bg-amber-950/60 text-amber-400 border-amber-800 animate-pulse'
                      }`}
                    >
                      {isAccepted ? 'Accepté' : isRefused ? 'Refusé' : 'En attente décision'}
                    </span>
                  </div>

                  <div className="text-lg font-black text-white">
                    {q.amount.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} {q.currency}
                  </div>

                  {q.notes && <p className="text-xs text-zinc-400 italic">« {q.notes} »</p>}

                  {q.document_url && (
                    <a
                      href={
                        q.document_url.startsWith('http')
                          ? q.document_url
                          : `${(api.defaults.baseURL || '').replace(/\/api\/v1$/, '')}${q.document_url}`
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-[#A3DF02] hover:underline font-medium mt-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Télécharger le devis joint
                    </a>
                  )}

                  {/* If Refused: Show mandatory reason recorded in Section 12 */}
                  {isRefused && q.decision && (
                    <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-900/60 text-xs text-red-300 space-y-0.5 mt-2">
                      <div className="font-bold flex items-center gap-1 text-[11px]">
                        <XCircle className="w-3.5 h-3.5 text-red-400" />
                        Motif du refus client :
                      </div>
                      <div>
                        {q.decision.reason}
                        {q.decision.custom_reason ? ` — ${q.decision.custom_reason}` : ''}
                      </div>
                      <div className="text-[10px] text-zinc-500 font-mono">
                        Enregistré le{' '}
                        {format(new Date(q.decision.decided_at), 'dd/MM/yyyy HH:mm', { locale: fr })} par{' '}
                        {q.decision.user_name}
                      </div>
                    </div>
                  )}
                </div>

                {/* Actions / Decision buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  {isPending ? (
                    <>
                      <button
                        onClick={() => {
                          setDecisionType('ACCEPTE');
                          setShowDecisionModal(q);
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        Valider Accepté
                      </button>
                      <button
                        onClick={() => {
                          setDecisionType('REFUSE');
                          setShowDecisionModal(q);
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold text-red-300 hover:text-white bg-red-950/50 hover:bg-red-900/60 border border-red-800 flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Refusé
                      </button>
                    </>
                  ) : (
                    <span className="text-xs text-zinc-500 font-mono">Décision clôturée</span>
                  )}
                  <button
                    type="button"
                    onClick={() => openEditModal(q)}
                    className="p-1.5 rounded-lg bg-[#171C18] border border-[#293029] hover:border-[#A3DF02] text-zinc-300 hover:text-[#A3DF02] cursor-pointer"
                    title="Modifier le devis"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteQuotation(q)}
                    className="p-1.5 rounded-lg bg-[#171C18] border border-[#293029] hover:border-red-500 text-zinc-400 hover:text-red-400 cursor-pointer"
                    title="Supprimer le devis"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Nouveau Devis */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#171C18] border border-[#293029] rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 border-b border-[#293029] mb-4">
              <h3 className="text-sm font-bold text-white">
                {editingQuotation ? `Modifier Devis ${editingQuotation.quotation_number}` : 'Établir un Nouveau Devis'}
              </h3>
              <button onClick={() => setShowCreateModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOrUpdateQuotation} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Montant HT / TTC (DZD) <span className="text-[#A3DF02]">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value === '' ? '' : parseFloat(e.target.value))}
                  placeholder="ex: 850000"
                  className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-[#A3DF02]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Notes commerciales / Conditions</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Remise accordée, modalité de paiement 50% commande / 50% réception..."
                  className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Joindre fichier Devis (PDF / Image)
                </label>
                <label className="flex items-center gap-2 bg-[#101411] border border-dashed border-[#293029] hover:border-[#A3DF02] rounded-xl px-3 py-2.5 text-xs text-zinc-300 cursor-pointer">
                  <Upload className="w-4 h-4 text-[#A3DF02] shrink-0" />
                  <span className="truncate">
                    {selectedFile ? selectedFile.name : (editingQuotation?.document_url ? 'Remplacer le fichier existant...' : 'Choisir un fichier PDF / Image...')}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,image/*,.doc,.docx,.xls,.xlsx"
                    className="hidden"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#293029]">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-3.5 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-white"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202]"
                >
                  {submitting ? 'Création...' : 'Valider le devis'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Décision Devis (Accepté / Refusé avec motif obligatoire) */}
      {showDecisionModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#171C18] border border-[#293029] rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 border-b border-[#293029] mb-4">
              <h3 className="text-sm font-bold text-white">
                {decisionType === 'ACCEPTE' ? 'Confirmer l’Acceptation du Devis' : 'Enregistrer le Refus du Devis'}
              </h3>
              <button onClick={() => setShowDecisionModal(null)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordDecision} className="space-y-4">
              {decisionType === 'ACCEPTE' ? (
                <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-800/80 text-xs text-emerald-300 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Validation du Devis {showDecisionModal.quotation_number}
                  </div>
                  <p className="text-zinc-300">
                    Cette action valide le montant de{' '}
                    <b>{showDecisionModal.amount.toLocaleString('fr-FR')} DZD</b> et fera progresser
                    automatiquement le workflow vers l'étape <b>Attachement / Engagement</b>.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-red-950/40 border border-red-800/80 text-xs text-red-300">
                    <div className="font-bold mb-1 flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 text-red-400" />
                      Motif de Refus Obligatoire
                    </div>
                    <p className="text-zinc-300">
                      Conformément à la spécification de traçabilité, le motif du refus doit être consigné dans
                      l'historique immuable.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">
                      Catégorie de motif <span className="text-red-400">*</span>
                    </label>
                    <select
                      value={refusalReason}
                      onChange={(e) => setRefusalReason(e.target.value)}
                      className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
                    >
                      {REFUSAL_REASONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1">Précisions complémentaires</label>
                    <textarea
                      rows={2}
                      value={customReason}
                      onChange={(e) => setCustomReason(e.target.value)}
                      placeholder="Détails (ex: concurrent a proposé 10% moins cher sur caméras Dahua...)"
                      className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#293029]">
                <button
                  type="button"
                  onClick={() => setShowDecisionModal(null)}
                  className="px-3.5 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-white"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`px-4 py-2 rounded-xl text-xs font-bold ${
                    decisionType === 'ACCEPTE'
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'bg-red-600 hover:bg-red-500 text-white'
                  }`}
                >
                  {submitting ? 'Traitement...' : 'Confirmer la décision'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

