import React, { useState, useEffect } from 'react';
import { notificationService } from '../../services/notificationService';
import { useNotificationStore } from '../../stores/notificationStore';
import { Notification } from '../../types';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  CheckCheck,
  AlertTriangle,
  ArrowRight,
  Filter,
  BellOff
} from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export const NotificationCenter: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [category, setCategory] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchNotifs = async () => {
    setLoading(true);
    try {
      const data = await notificationService.getNotifications(category || undefined);
      setNotifications(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifs();
  }, [category]);

  const handleMarkRead = async (id: number) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications(notifications.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
      useNotificationStore.getState().fetchNotifications();
    } catch (e) {
      console.error(e);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications(notifications.map((n) => ({ ...n, is_read: true })));
      useNotificationStore.getState().fetchNotifications();
    } catch (e) {
      console.error(e);
    }
  };

  const handleIgnoreClient = async (clientId?: number) => {
    if (!clientId) return;
    if (!window.confirm("Ne plus recevoir d'alertes pour ce client ? Vous pourrez réactiver dans Paramètres.")) return;
    try {
      await notificationService.ignoreClient(clientId);
      alert('Alertes désactivées pour ce client.');
      fetchNotifs();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#171C18] border border-[#293029] p-5 rounded-2xl shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#A3DF02]" />
            Centre de Notifications & Relances Automatiques
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            Moteur de relance workflow (1h / 24h), alertes de sécurité et rappels d'échéances
          </p>
        </div>

        <button
          onClick={handleMarkAllRead}
          className="px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-300 bg-[#101411] hover:bg-zinc-800 border border-[#293029] transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <CheckCheck className="w-4 h-4 text-[#A3DF02]" />
          Tout marquer comme lu
        </button>
      </div>

      {/* Category Filter Tabs (Section 21) */}
      <div className="bg-[#171C18] border border-[#293029] p-3 rounded-xl flex items-center gap-1.5 overflow-x-auto text-xs">
        {[
          { label: 'Toutes', val: '' },
          { label: 'Importantes & Urgentes', val: 'IMPORTANT' },
          { label: 'Workflow', val: 'WORKFLOW' },
          { label: 'Tâches', val: 'TASK' },
          { label: 'Maintenance SAV', val: 'MAINTENANCE' },
          { label: 'Documents', val: 'DOCUMENT' },
          { label: 'Système', val: 'SYSTEM' },
        ].map((tab) => (
          <button
            key={tab.label}
            onClick={() => setCategory(tab.val)}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              category === tab.val
                ? 'bg-[#A3DF02] text-black font-bold'
                : 'bg-[#101411] text-zinc-400 hover:text-white border border-[#293029]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Notification items list */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 bg-[#171C18] border border-[#293029] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="bg-[#171C18] border border-[#293029] rounded-2xl p-12 text-center text-zinc-500 text-xs">
          Aucune notification dans cette catégorie.
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => {
            const isUrgent = n.priority === 'URGENT' || n.priority === 'IMPORTANT';

            return (
              <div
                key={n.id}
                className={`p-4 rounded-xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  !n.is_read
                    ? 'bg-[#171C18] border-[#A3DF02]/40 shadow-sm'
                    : 'bg-[#121613] border-[#293029] opacity-80'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    {!n.is_read && <span className="w-2 h-2 rounded-full bg-[#A3DF02] shrink-0" />}
                    <span className="font-bold text-sm text-white">{n.title}</span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase ${
                        isUrgent
                          ? 'bg-red-950/60 text-red-400 border-red-800'
                          : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                      }`}
                    >
                      {n.type}
                    </span>
                    <span className="text-[10px] text-zinc-500 font-mono">
                      {format(new Date(n.created_at), 'dd/MM/yyyy HH:mm', { locale: fr })}
                    </span>
                  </div>

                  <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-line">{n.message}</p>
                </div>

                {/* Notification actions */}
                <div className="flex items-center gap-2 shrink-0">
                  {n.client_id && (
                    <>
                      <button
                        onClick={() => navigate(`/clients/${n.client_id}`)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202] flex items-center gap-1 shadow-sm cursor-pointer"
                      >
                        Ouvrir Client <ArrowRight className="w-3.5 h-3.5" />
                      </button>

                      {/* Section 20 Action: Ignore this client directly from notification */}
                      <button
                        onClick={() => handleIgnoreClient(n.client_id)}
                        className="p-1.5 rounded-lg bg-[#101411] border border-[#293029] hover:bg-zinc-800 text-zinc-400 hover:text-amber-400"
                        title="Ignorer ce client (ne plus recevoir d'alertes)"
                      >
                        <BellOff className="w-4 h-4" />
                      </button>
                    </>
                  )}

                  {!n.is_read && (
                    <button
                      onClick={() => handleMarkRead(n.id)}
                      className="p-1.5 rounded-lg bg-[#101411] border border-[#293029] hover:bg-zinc-800 text-zinc-400 hover:text-white"
                      title="Marquer comme lu"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

