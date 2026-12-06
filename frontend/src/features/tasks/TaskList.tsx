import React, { useState, useEffect } from 'react';
import { taskService } from '../../services/taskService';
import { Task } from '../../types';
import { CheckSquare, Plus, Filter, Calendar, Clock, User, AlertCircle, X, Check } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useAuthStore } from '../../stores/authStore';
import { hasSectionAccess } from '../../utils/pagePermissions';

export const TaskList: React.FC = () => {
  const { user } = useAuthStore();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [assignedToMe, setAssignedToMe] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'NORMAL',
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const data = await taskService.getTasks({
        assigned_to_me: assignedToMe || undefined,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
      });
      setTasks(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [assignedToMe, statusFilter, priorityFilter]);

  const handleToggleStatus = async (task: Task) => {
    const nextStatus = task.status === 'TERMINE' ? 'A_FAIRE' : 'TERMINE';
    try {
      await taskService.updateTask(task.id, { status: nextStatus });
      setTasks(tasks.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) return;
    setSubmitting(true);
    try {
      await taskService.createTask(formData as any);
      setShowModal(false);
      setFormData({ title: '', description: '', priority: 'NORMAL' });
      fetchTasks();
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#171C18] border border-[#293029] p-5 rounded-2xl shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-[#A3DF02]" />
            Gestion des Tâches Internes & Opérations
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            Coordination technique, affectations des techniciens et suivi des livrables
          </p>
        </div>

        {hasSectionAccess(user, 'tasks', 'create_task') && (
          <button
            onClick={() => setShowModal(true)}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202] transition-colors flex items-center gap-1.5 shadow-md shadow-[#A3DF02]/20 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            Nouvelle Tâche
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="bg-[#171C18] border border-[#293029] p-3 rounded-xl flex items-center gap-3 overflow-x-auto text-xs">
        <label className="flex items-center gap-2 cursor-pointer bg-[#101411] px-3 py-1.5 rounded-lg border border-[#293029]">
          <input
            type="checkbox"
            checked={assignedToMe}
            onChange={(e) => setAssignedToMe(e.target.checked)}
            className="rounded accent-[#A3DF02]"
          />
          <span className="font-semibold text-zinc-200">Assignées à moi</span>
        </label>

        <div className="flex items-center gap-1">
          {['', 'A_FAIRE', 'EN_COURS', 'TERMINE'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#A3DF02] text-black font-bold'
                  : 'bg-[#101411] text-zinc-400 hover:text-white border border-[#293029]'
              }`}
            >
              {st === '' ? 'Tous les statuts' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Task List */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-16 bg-[#171C18] border border-[#293029] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="bg-[#171C18] border border-[#293029] rounded-2xl p-12 text-center text-zinc-500 text-xs">
          Aucune tâche trouvée avec ces critères.
        </div>
      ) : (
        <div className="space-y-2.5">
          {tasks.map((task) => {
            const isDone = task.status === 'TERMINE';

            return (
              <div
                key={task.id}
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                  isDone
                    ? 'bg-[#101411]/50 border-[#293029] opacity-60'
                    : 'bg-[#171C18] border-[#293029] hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    onClick={() => handleToggleStatus(task)}
                    className={`w-5 h-5 rounded flex items-center justify-center border transition-colors shrink-0 ${
                      isDone
                        ? 'bg-[#A3DF02] border-[#A3DF02] text-black'
                        : 'border-zinc-600 hover:border-[#A3DF02]'
                    }`}
                  >
                    {isDone && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </button>

                  <div className="min-w-0">
                    <span
                      className={`text-xs font-semibold block truncate ${
                        isDone ? 'line-through text-zinc-500' : 'text-white'
                      }`}
                    >
                      {task.title}
                    </span>

                    <div className="flex items-center gap-3 text-[10px] text-zinc-500 font-mono mt-0.5">
                      {task.client_name && (
                        <span className="text-[#A3DF02] font-semibold">{task.client_name}</span>
                      )}
                      <span>Priorité : <b>{task.priority}</b></span>
                      <span>Assigné : {task.assigned_user_name || 'Non assigné'}</span>
                    </div>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase shrink-0 ${
                    task.priority === 'URGENT'
                      ? 'bg-red-950/60 text-red-400 border-red-800'
                      : task.priority === 'HIGH'
                      ? 'bg-amber-950/60 text-amber-400 border-amber-800'
                      : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                  }`}
                >
                  {task.priority}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Nouvelle Tâche */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#171C18] border border-[#293029] rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 border-b border-[#293029] mb-4">
              <h3 className="text-sm font-bold text-white">Créer une Tâche</h3>
              <button onClick={() => setShowModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Titre de la tâche</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="ex: Vérification des branchements d'alarme"
                  className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Priorité</label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  className="w-full bg-[#101411] border border-[#293029] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A3DF02]"
                >
                  <option value="LOW">Basse (Low)</option>
                  <option value="NORMAL">Normale</option>
                  <option value="HIGH">Haute</option>
                  <option value="URGENT">Urgente</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Description / Consignes</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Instructions détaillées pour le technicien..."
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
                  {submitting ? 'Création...' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

