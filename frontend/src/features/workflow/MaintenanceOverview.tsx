import React, { useState, useEffect } from 'react';
import { workflowService } from '../../services/workflowService';
import { MaintenanceIntervention } from '../../types';
import { Link } from 'react-router-dom';
import { Wrench, CheckCircle, Clock, AlertTriangle, ArrowRight, User } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export const MaintenanceOverview: React.FC = () => {
  const [interventions, setInterventions] = useState<MaintenanceIntervention[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const fetchMaintenances = async () => {
    setLoading(true);
    try {
      const data = await workflowService.getAllMaintenances();
      setInterventions(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMaintenances();
  }, []);

  const filtered = statusFilter
    ? interventions.filter((m) => m.status === statusFilter)
    : interventions;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#171C18] border border-[#293029] p-5 rounded-2xl shadow-sm">
        <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
          <Wrench className="w-5 h-5 text-[#A3DF02]" />
          Supervision des Interventions SAV & Maintenance
        </h1>
        <p className="text-xs text-zinc-400 mt-0.5">
          Suivi des visites préventives, dépannages curatifs et interventions d'urgence sur site
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="bg-[#171C18] border border-[#293029] p-3 rounded-xl flex items-center gap-1.5 overflow-x-auto text-xs">
        {['', 'PLANIFIEE', 'EN_COURS', 'TERMINEE'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
              statusFilter === st
                ? 'bg-[#A3DF02] text-black font-bold'
                : 'bg-[#101411] text-zinc-400 hover:text-white border border-[#293029]'
            }`}
          >
            {st === '' ? 'Toutes les interventions' : st}
          </button>
        ))}
      </div>

      {/* Interventions List */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 bg-[#171C18] border border-[#293029] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[#171C18] border border-[#293029] rounded-2xl p-12 text-center text-zinc-500 text-xs">
          Aucune intervention trouvée.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((m) => (
            <div
              key={m.id}
              className="bg-[#171C18] border border-[#293029] hover:border-zinc-700 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#A3DF02] bg-[#A3DF02]/10 px-2 py-0.5 rounded border border-[#A3DF02]/30">
                    {m.code}
                  </span>
                  <span className="text-xs font-bold text-white">{m.intervention_type}</span>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                      m.status === 'TERMINEE'
                        ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800'
                        : m.status === 'PLANIFIEE'
                        ? 'bg-blue-950/60 text-blue-400 border-blue-800'
                        : 'bg-amber-950/60 text-amber-400 border-amber-800'
                    }`}
                  >
                    {m.status}
                  </span>
                </div>

                <div className="text-xs text-zinc-200 font-medium">
                  {m.problem_reported || 'Visite technique'}
                </div>

                <div className="flex items-center gap-4 text-[11px] text-zinc-500">
                  <span className="flex items-center gap-1">
                    <User className="w-3.5 h-3.5" />
                    Technicien : <b className="text-zinc-300">{m.technician_name || 'Non assigné'}</b>
                  </span>
                  <span>{format(new Date(m.intervention_date), 'dd/MM/yyyy HH:mm', { locale: fr })}</span>
                </div>
              </div>

              <Link
                to={`/clients/${m.client_id}`}
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202] flex items-center gap-1.5 self-start md:self-center transition-colors"
              >
                Dossier Client <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

