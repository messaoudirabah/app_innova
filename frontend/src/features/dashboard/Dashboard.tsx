import React, { useState, useEffect } from 'react';
import { dashboardService } from '../../services/dashboardService';
import { DashboardStats } from '../../types';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  Briefcase,
  FileCheck,
  Wrench,
  ShieldCheck,
  CheckSquare,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  Plus
} from 'lucide-react';
import { StageBadge } from '../../components/StageBadge';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useAuthStore } from '../../stores/authStore';
import { hasSectionAccess } from '../../utils/pagePermissions';

export const Dashboard: React.FC = () => {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const data = await dashboardService.getStats();
        setStats(data);
      } catch (err) {
        console.error('Failed to load dashboard stats', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 bg-[#171C18] rounded-xl border border-[#293029]" />
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-24 bg-[#171C18] rounded-xl border border-[#293029]" />
          ))}
        </div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#171C18] border border-[#293029] p-5 rounded-2xl shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">Tableau de Bord Opérationnel</h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            Supervision globale des dossiers clients, workflows actifs et interventions
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/clients?new=true"
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202] transition-colors flex items-center gap-1.5 shadow-md shadow-[#A3DF02]/20"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            Nouveau Client
          </Link>
          <Link
            to="/tasks"
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-[#101411] hover:bg-zinc-800 border border-[#293029] transition-colors flex items-center gap-1.5"
          >
            <CheckSquare className="w-4 h-4" />
            Mes Tâches
          </Link>
        </div>
      </div>

      {/* Urgent Action Alerts */}
      {hasSectionAccess(user, 'dashboard', 'overdue_alerts') && stats.urgent_alerts && stats.urgent_alerts.length > 0 && (
        <div className="p-4 rounded-xl bg-red-950/40 border border-red-800/80 text-zinc-200">
          <div className="flex items-center gap-2 text-xs font-bold text-red-400 mb-2 font-mono uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4" />
            Attention : {stats.urgent_alerts.length} Action(s) Urgente(s) Requise(s)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
            {stats.urgent_alerts.map((alert) => (
              <div
                key={alert.id}
                onClick={() => alert.client_id && navigate(`/clients/${alert.client_id}`)}
                className="p-2.5 rounded-lg bg-black/50 border border-red-900/50 hover:border-red-600 cursor-pointer transition-all flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-white">{alert.title}</div>
                  <div className="text-[11px] text-zinc-400 line-clamp-1">{alert.message}</div>
                </div>
                <ArrowRight className="w-4 h-4 text-red-400 shrink-0 ml-2" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Core KPI Cards */}
      {hasSectionAccess(user, 'dashboard', 'kpis') && (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {/* Clients */}
        <div className="bg-[#171C18] border border-[#293029] p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span>Clients</span>
            <Users className="w-4 h-4 text-[#A3DF02]" />
          </div>
          <div className="text-2xl font-black text-white">{stats.clients.total}</div>
          <div className="text-[11px] text-zinc-500 font-medium">
            <span className="text-[#A3DF02] font-semibold">{stats.clients.nouveaux}</span> nouveaux
          </div>
        </div>

        {/* Projets */}
        <div className="bg-[#171C18] border border-[#293029] p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span>Projets Actifs</span>
            <Briefcase className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-black text-white">{stats.projects.actifs}</div>
          <div className="text-[11px] text-zinc-500 font-medium">
            {stats.projects.en_retard > 0 ? (
              <span className="text-red-400 font-semibold">{stats.projects.en_retard} en retard</span>
            ) : (
              <span className="text-emerald-400">100% dans les délais</span>
            )}
          </div>
        </div>

        {/* Devis */}
        <div className="bg-[#171C18] border border-[#293029] p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span>Taux Devis</span>
            <TrendingUp className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-black text-white">{stats.quotations.taux_acceptation_pct}%</div>
          <div className="text-[11px] text-zinc-500 font-medium">
            <span className="text-emerald-400 font-semibold">{stats.quotations.acceptes}</span> acceptés
          </div>
        </div>

        {/* CA Validé */}
        <div className="bg-[#171C18] border border-[#293029] p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span>CA Devis Validés</span>
            <FileCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-lg font-black text-emerald-400 truncate">
            {(stats.quotations.montant_total_accepte / 1000).toLocaleString('fr-FR')} k
          </div>
          <div className="text-[10px] text-zinc-500 font-mono">Dinar Algérien (DZD)</div>
        </div>

        {/* Garanties */}
        <div className="bg-[#171C18] border border-[#293029] p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span>Sous Garantie</span>
            <ShieldCheck className="w-4 h-4 text-[#A3DF02]" />
          </div>
          <div className="text-2xl font-black text-white">{stats.warranty.actives}</div>
          <div className="text-[11px] text-zinc-500 font-medium">
            {stats.warranty.bientot_expirees > 0 && (
              <span className="text-amber-400 font-semibold">{stats.warranty.bientot_expirees} à renouveler</span>
            )}
          </div>
        </div>

        {/* Maintenance SAV */}
        <div className="bg-[#171C18] border border-[#293029] p-4 rounded-xl space-y-1">
          <div className="flex items-center justify-between text-zinc-400 text-xs">
            <span>Interventions SAV</span>
            <Wrench className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-black text-white">{stats.maintenance.total}</div>
          <div className="text-[11px] text-zinc-500 font-medium">
            <span className="text-blue-400 font-semibold">{stats.maintenance.planifiees}</span> planifiées
          </div>
        </div>
      </div>
      )}

      {/* Workflow Pipeline Distribution */}
      {hasSectionAccess(user, 'dashboard', 'stage_breakdown') && (
      <div className="bg-[#171C18] border border-[#293029] rounded-2xl p-5 shadow-sm">
        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3 font-mono">
          Répartition dans le Pipeline Workflow
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
          {Object.entries(stats.pipeline_stages).map(([stage, count]) => (
            <div key={stage} className="bg-[#101411] border border-zinc-800/80 p-2.5 rounded-xl text-center">
              <span className="text-lg font-black text-white block">{count}</span>
              <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-tight block truncate mt-0.5">
                {stage}
              </span>
            </div>
          ))}
        </div>
      </div>
      )}

      {/* Recent Activity Timeline Stream */}
      {hasSectionAccess(user, 'dashboard', 'recent_activity') && (
      <div className="bg-[#171C18] border border-[#293029] rounded-2xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-white tracking-tight">Activité Récente & Événements Workflow</h3>
          <span className="text-xs font-mono text-zinc-500">Traçabilité Immuable</span>
        </div>

        <div className="space-y-3">
          {stats.recent_activities.length === 0 ? (
            <p className="text-xs text-zinc-500 text-center py-6">Aucune activité récente enregistrée.</p>
          ) : (
            stats.recent_activities.map((act) => (
              <div
                key={act.id}
                className="flex items-start gap-3 p-3 rounded-xl bg-[#101411]/60 border border-zinc-800/60 hover:border-zinc-700 transition-colors"
              >
                <div className="w-2 h-2 rounded-full bg-[#A3DF02] mt-1.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-zinc-200">{act.user_name}</span>
                    <span className="text-[10px] text-zinc-500 font-mono">
                      {act.created_at ? format(new Date(act.created_at), 'dd/MM/yyyy HH:mm', { locale: fr }) : '-'}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-0.5">{act.description}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      )}
    </div>
  );
};

