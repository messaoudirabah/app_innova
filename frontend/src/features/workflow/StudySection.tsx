import React, { useState } from 'react';
import { Study, StudyNote } from '../../types';
import { workflowService } from '../../services/workflowService';
import { FileText, Plus, MessageSquare, Save, CheckCircle2 } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface StudySectionProps {
  clientId: number;
  projectId?: number;
  study: Study | null;
  onRefresh: () => void;
}

export const StudySection: React.FC<StudySectionProps> = ({ clientId, projectId, study, onRefresh }) => {
  const [isEditing, setIsEditing] = useState(!study);
  const [formData, setFormData] = useState({
    title: study?.title || "Étude technique d'installation",
    technical_info: study?.technical_info || '',
    client_requirements: study?.client_requirements || '',
    problems_identified: study?.problems_identified || '',
    proposed_solution: study?.proposed_solution || '',
    measurements: study?.measurements || '',
    equipment_required: study?.equipment_required || '',
    estimated_duration: study?.estimated_duration || '7 jours',
    estimated_cost: study?.estimated_cost || 0,
  });

  const [noteContent, setNoteContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [addingNote, setAddingNote] = useState(false);

  const handleSaveStudy = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (!study) {
        await workflowService.startStudy(clientId, formData, projectId);
      } else {
        await workflowService.updateStudy(clientId, formData, projectId);
      }
      setIsEditing(false);
      onRefresh();
    } catch (err) {
      console.error(err);
      alert("Erreur lors de l'enregistrement de l'étude.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    setAddingNote(true);
    try {
      await workflowService.addStudyNote(clientId, noteContent.trim(), projectId);
      setNoteContent('');
      onRefresh();
    } catch (err) {
      console.error(err);
      alert("Erreur lors de l'ajout de la note.");
    } finally {
      setAddingNote(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-[#293029]">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#A3DF02]" />
            Dossier d'Étude Technique & Spécifications
          </h3>
          <p className="text-xs text-zinc-400">
            Relevé sur site, cahier des charges client, métrés et équipements recommandés
          </p>
        </div>

        {study && !isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-zinc-300 hover:text-white bg-[#101411] border border-[#293029] hover:border-zinc-700"
          >
            Modifier les spécifications
          </button>
        )}
      </div>

      {/* Main Specs Form or Display */}
      {isEditing ? (
        <form onSubmit={handleSaveStudy} className="bg-[#101411] border border-[#293029] rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Intitulé de l'étude</label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full bg-[#171C18] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Besoins exprimés par le client</label>
              <textarea
                rows={3}
                value={formData.client_requirements}
                onChange={(e) => setFormData({ ...formData, client_requirements: e.target.value })}
                placeholder="Objectifs de surveillance, zones sensibles, accès restreints..."
                className="w-full bg-[#171C18] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Contraintes & Problèmes identifiés</label>
              <textarea
                rows={3}
                value={formData.problems_identified}
                onChange={(e) => setFormData({ ...formData, problems_identified: e.target.value })}
                placeholder="Alimentation électrique éloignée, hauteur de mât, obstacles visuels..."
                className="w-full bg-[#171C18] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Solution technique préconisée</label>
              <textarea
                rows={3}
                value={formData.proposed_solution}
                onChange={(e) => setFormData({ ...formData, proposed_solution: e.target.value })}
                placeholder="Architecture IP, topologie réseau, caméras infrarouges..."
                className="w-full bg-[#171C18] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Métrés & distances mesurées</label>
              <textarea
                rows={3}
                value={formData.measurements}
                onChange={(e) => setFormData({ ...formData, measurements: e.target.value })}
                placeholder="Périmètre 450m, tranchée 60m, passage câble 120m..."
                className="w-full bg-[#171C18] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Équipements et matériel requis</label>
              <textarea
                rows={2}
                value={formData.equipment_required}
                onChange={(e) => setFormData({ ...formData, equipment_required: e.target.value })}
                placeholder="ex: 16x Caméras 4K, 1x NVR 32 voies, 2x Switch PoE 24 ports, 1x Baie 19 pouces..."
                className="w-full bg-[#171C18] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Durée estimée des travaux</label>
              <input
                type="text"
                value={formData.estimated_duration}
                onChange={(e) => setFormData({ ...formData, estimated_duration: e.target.value })}
                placeholder="ex: 10 jours ouvrés"
                className="w-full bg-[#171C18] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Budget indicatif estimé (DZD)</label>
              <input
                type="number"
                value={formData.estimated_cost}
                onChange={(e) => setFormData({ ...formData, estimated_cost: parseFloat(e.target.value) || 0 })}
                placeholder="Montant indicatif DZD"
                className="w-full bg-[#171C18] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#293029]">
            {study && (
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-zinc-400 hover:text-white"
              >
                Annuler
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202] disabled:opacity-50 flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Enregistrement...' : "Enregistrer l'étude"}
            </button>
          </div>
        </form>
      ) : study ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#101411] border border-[#293029] p-4 rounded-xl space-y-3">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
                Besoins Client
              </span>
              <p className="text-xs text-zinc-200 mt-1 whitespace-pre-line leading-relaxed">
                {study.client_requirements || 'Non spécifié.'}
              </p>
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
                Solution Technique
              </span>
              <p className="text-xs text-zinc-200 mt-1 whitespace-pre-line leading-relaxed">
                {study.proposed_solution || 'Non spécifié.'}
              </p>
            </div>
          </div>

          <div className="bg-[#101411] border border-[#293029] p-4 rounded-xl space-y-3">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
                Métrés & Contraintes
              </span>
              <p className="text-xs text-zinc-200 mt-1 whitespace-pre-line leading-relaxed">
                {study.measurements || study.problems_identified || 'Non renseigné.'}
              </p>
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
                Matériel Recommandé
              </span>
              <p className="text-xs text-zinc-200 mt-1 whitespace-pre-line leading-relaxed">
                {study.equipment_required || 'Matériel standard.'}
              </p>
            </div>
            <div className="flex items-center gap-4 pt-2 border-t border-[#293029] text-xs">
              <div>
                <span className="text-zinc-500 text-[10px]">Durée estimée :</span>{' '}
                <span className="font-semibold text-white">{study.estimated_duration || 'N/A'}</span>
              </div>
              <div>
                <span className="text-zinc-500 text-[10px]">Coût prévisionnel :</span>{' '}
                <span className="font-bold text-[#A3DF02]">
                  {study.estimated_cost?.toLocaleString('fr-FR')} DZD
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-[#101411] border border-[#293029] rounded-xl p-8 text-center space-y-2">
          <p className="text-xs text-zinc-400">Aucune étude technique ouverte pour ce client.</p>
          <button
            onClick={() => setIsEditing(true)}
            className="px-4 py-2 rounded-xl text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202]"
          >
            Ouvrir l'Étude Technique
          </button>
        </div>
      )}

      {/* Unlimited Study Notes Section (Section 10) */}
      <div className="bg-[#101411] border border-[#293029] rounded-xl p-5 space-y-4">
        <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 font-mono flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#A3DF02]" />
          Notes Techniques & Relevés de Terrain ({study?.notes?.length || 0})
        </h4>

        {/* Add Note Form */}
        <form onSubmit={handleAddNote} className="flex gap-2">
          <input
            type="text"
            required
            placeholder="Ajouter une observation technique (ex: Tranchée nécessaire sur 40m, alimentation 220V disponible...)"
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            className="flex-1 bg-[#171C18] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
          />
          <button
            type="submit"
            disabled={addingNote || !study}
            className="px-4 py-2 rounded-xl text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202] disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {addingNote ? 'Ajout...' : 'Ajouter Note'}
          </button>
        </form>

        {/* Notes list */}
        <div className="space-y-2.5 pt-2">
          {(!study || study.notes.length === 0) ? (
            <p className="text-xs text-zinc-500 text-center py-4">Aucune note technique enregistrée pour l'instant.</p>
          ) : (
            study.notes.map((note) => (
              <div
                key={note.id}
                className="p-3 rounded-lg bg-[#171C18] border border-[#293029] text-xs space-y-1"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-zinc-200">{note.user_name}</span>
                  <span className="text-[10px] text-zinc-500 font-mono">
                    {format(new Date(note.created_at), 'dd/MM/yyyy HH:mm', { locale: fr })}
                  </span>
                </div>
                <p className="text-zinc-300 leading-relaxed">{note.content}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
