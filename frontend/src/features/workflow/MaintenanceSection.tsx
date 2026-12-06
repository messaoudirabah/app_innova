import React, { useState } from 'react';
import { MaintenanceIntervention } from '../../types';
import { workflowService } from '../../services/workflowService';
import { Wrench, Plus, CheckCircle, X, Pencil, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface MaintenanceSectionProps {
  clientId: number;
  projectId?: number;
  maintenances: MaintenanceIntervention[];
  onRefresh: () => void;
}

export const MaintenanceSection: React.FC<MaintenanceSectionProps> = ({ clientId, projectId, maintenances, onRefresh }) => {
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<{
    intervention_type: string;
    problem_reported: string;
    diagnosis: string;
    work_performed: string;
    equipment_affected: string;
    parts_replaced: string;
    duration_hours: number;
    status: 'PLANIFIEE' | 'EN_COURS' | 'TERMINEE' | 'ANNULEE';
    technician_notes: string;
  }>({
    intervention_type: 'Préventive',
    problem_reported: '',
    diagnosis: '',
    work_performed: '',
    equipment_affected: '',
    parts_replaced: '',
    duration_hours: 2,
    status: 'PLANIFIEE',
    technician_notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const openCreateModal = () => {
    setEditingId(null);
    setFormData({
      intervention_type: 'Préventive',
      problem_reported: '',
      diagnosis: '',
      work_performed: '',
      equipment_affected: '',
      parts_replaced: '',
      duration_hours: 2,
      status: 'PLANIFIEE',
      technician_notes: '',
    });
    setShowModal(true);
  };

  const openEditModal = (m: MaintenanceIntervention) => {
    setEditingId(m.id);
    setFormData({
      intervention_type: m.intervention_type || 'Préventive',
      problem_reported: m.problem_reported || '',
      diagnosis: m.diagnosis || '',
      work_performed: m.work_performed || '',
      equipment_affected: m.equipment_affected || '',
      parts_replaced: m.parts_replaced || '',
      duration_hours: m.duration_hours || 2,
      status: m.status,
      technician_notes: m.technician_notes || '',
    });
    setShowModal(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingId) {
        await workflowService.updateMaintenance(editingId, formData);
      } else {
        await workflowService.createMaintenance(clientId, formData, projectId);
      }
      setShowModal(false);
      setEditingId(null);
      onRefresh();
    } catch (err) {
      console.error(err);
      alert("Erreur lors de l'enregistrement de l'intervention.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (m: MaintenanceIntervention) => {
    if (!window.confirm(`Supprimer l'intervention ${m.code} ?`)) return;
    try {
      await workflowService.deleteMaintenance(m.id);
      onRefresh();
    } catch (err) {
      console.error(err);
      alert("Erreur lors de la suppression de l'intervention.");
    }
  };

  const handleUpdateStatus = async (id: number, newStatus: string) => {
    try {
      await workflowService.updateMaintenance(id, { status: newStatus as any });
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-[#293029]">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Wrench className="w-4 h-4 text-[#A3DF02]" />
            Étape 9 : Maintenance, SAV & Visites Périodiques ({maintenances.length})
          </h3>
          <p className="text-xs text-zinc-400">
            Fiches d'intervention technique, diagnostics, pièces changées et rapport SAV
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202] flex items-center gap-1.5 shadow-md shadow-[#A3DF02]/20 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Nouvelle Intervention
        </button>
      </div>

      {maintenances.length === 0 ? (
        <div className="bg-[#101411] border border-[#293029] rounded-xl p-8 text-center space-y-2">
          <Wrench className="w-8 h-8 text-zinc-600 mx-auto" />
          <p className="text-xs text-zinc-400">Aucune intervention de maintenance enregistrée pour ce client.</p>
          <button
            onClick={() => setShowModal(true)}
            className="text-xs text-[#A3DF02] font-semibold hover:underline"
          >
            Planifier une visite préventive ou SAV
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {maintenances.map((m) => {
            const isCompleted = m.status === 'TERMINEE';
            const isPlanned = m.status === 'PLANIFIEE';

            return (
              <div
                key={m.id}
                className="bg-[#101411] border border-[#293029] rounded-xl p-4 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-zinc-800/80">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#A3DF02] bg-[#A3DF02]/10 px-2 py-0.5 rounded border border-[#A3DF02]/30">
                      {m.code}
                    </span>
                    <span className="text-xs font-bold text-white">{m.intervention_type}</span>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                        isCompleted
                          ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800'
                          : isPlanned
                          ? 'bg-blue-950/60 text-blue-400 border-blue-800'
                          : 'bg-amber-950/60 text-amber-400 border-amber-800'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-zinc-400">
                    <span>Tech : <b className="text-zinc-200">{m.technician_name || 'Non assigné'}</b></span>
                    <span>{format(new Date(m.intervention_date), 'dd/MM/yyyy HH:mm', { locale: fr })}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {m.problem_reported && (
                    <div>
                      <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-500 block">Problème Signalé</span>
                      <p className="text-zinc-200 mt-0.5">{m.problem_reported}</p>
                    </div>
                  )}

                  {m.work_performed && (
                    <div>
                      <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-500 block">Travaux Réalisés</span>
                      <p className="text-zinc-200 mt-0.5">{m.work_performed}</p>
                    </div>
                  )}

                  {m.parts_replaced && (
                    <div className="md:col-span-2 bg-[#171C18] p-2.5 rounded-lg border border-[#293029]">
                      <span className="text-[10px] uppercase font-mono tracking-wider text-[#A3DF02] block font-semibold">
                        Pièces / Composants Remplacés
                      </span>
                      <p className="text-zinc-200 mt-0.5">{m.parts_replaced}</p>
                    </div>
                  )}
                </div>

                {/* Status Toggle & Edit/Delete buttons */}
                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-zinc-800/80">
                  {m.status !== 'TERMINEE' && (
                    <button
                      onClick={() => handleUpdateStatus(m.id, 'TERMINEE')}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold text-emerald-300 hover:text-white bg-emerald-950/40 border border-emerald-800 flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Clôturer Intervention
                    </button>
                  )}
                  {m.status === 'PLANIFIEE' && (
                    <button
                      onClick={() => handleUpdateStatus(m.id, 'EN_COURS')}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold text-amber-300 hover:text-white bg-amber-950/40 border border-amber-800 cursor-pointer"
                    >
                      Démarrer
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEditModal(m)}
                    className="p-1.5 rounded-lg bg-[#171C18] border border-[#293029] hover:border-[#A3DF02] text-zinc-300 hover:text-[#A3DF02] cursor-pointer"
                    title="Modifier l'intervention"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(m)}
                    className="p-1.5 rounded-lg bg-[#171C18] border border-[#293029] hover:border-red-500 text-zinc-400 hover:text-red-400 cursor-pointer"
                    title="Supprimer l'intervention"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Nouvelle Intervention */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#171C18] border border-[#293029] rounded-2xl w-full max-w-lg p-6 shadow-2xl relative my-8">
            <div className="flex items-center justify-between pb-3 border-b border-[#293029] mb-4">
              <h3 className="text-sm font-bold text-white">
                {editingId ? "Modifier l'Intervention SAV" : "Créer une Fiche d'Intervention SAV"}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Type d'intervention</label>
                <select
                  value={formData.intervention_type}
                  onChange={(e) => setFormData({ ...formData, intervention_type: e.target.value })}
                  className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
                >
                  <option value="Préventive">Visite Préventive (Entretien contractuel)</option>
                  <option value="Curative">Intervention Curative (Panne / Réparation)</option>
                  <option value="Urgence">Urgence Critique (Déplacement immédiat)</option>
                  <option value="Inspection">Audit & Contrôle de conformité</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Problème / Motif de l'intervention</label>
                <textarea
                  rows={2}
                  required
                  value={formData.problem_reported}
                  onChange={(e) => setFormData({ ...formData, problem_reported: e.target.value })}
                  placeholder="ex: Perte de signal caméra 4, disque dur plein, contrôle trimestriel..."
                  className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Équipements concernés</label>
                <input
                  type="text"
                  value={formData.equipment_affected}
                  onChange={(e) => setFormData({ ...formData, equipment_affected: e.target.value })}
                  placeholder="ex: Caméras dôme Sud, NVR 16 canaux..."
                  className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Pièces / Fournitures remplacées</label>
                <input
                  type="text"
                  value={formData.parts_replaced}
                  onChange={(e) => setFormData({ ...formData, parts_replaced: e.target.value })}
                  placeholder="ex: Disque WD Purple 4To, alimentation 12V 5A..."
                  className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#293029]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3.5 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-white"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202]"
                >
                  {submitting ? 'Enregistrement...' : editingId ? 'Enregistrer modifications' : "Créer l'intervention"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
