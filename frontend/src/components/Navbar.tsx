import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../stores/authStore';
import { useNotificationStore } from '../stores/notificationStore';
import { Bell, Search, LogOut, Check, ArrowRight, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuthStore();
  const {
    unreadCount,
    recentNotifs,
    activeToast,
    initPushChannels,
    fetchNotifications,
    markAllRead,
    dismissToast,
  } = useNotificationStore();
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    initPushChannels();
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 5000); // 5s live push poll
    return () => clearInterval(interval);
  }, []);

  const handleMarkAllRead = async () => {
    await markAllRead();
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/clients?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <>
    <header className="sticky top-0 z-40 h-16 bg-[#101411]/90 backdrop-blur-md border-b border-[#293029] px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2">
      {/* Brand & Search */}
      <div className="flex items-center gap-6 flex-1 max-w-xl">
        <Link to="/" className="flex items-center gap-2.5">
          <img
            src="./favicon.png"
            alt="INNOVA"
            className="w-8 h-8 rounded-lg object-cover shadow-[0_0_15px_rgba(163,223,2,0.4)]"
          />
          <div className="hidden sm:block">
            <h1 className="text-sm font-black text-white tracking-widest leading-none">INNOVA</h1>
            <span className="text-[10px] font-mono text-[#A3DF02] tracking-wider uppercase font-semibold">SYSTÈME v1.0</span>
          </div>
        </Link>

        {/* Global Search */}
        <form onSubmit={handleSearchSubmit} className="relative flex-1 hidden md:block">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Rechercher client, projet, devis, NIF, téléphone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#171C18] border border-[#293029] rounded-lg pl-9 pr-4 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-[#A3DF02] transition-colors"
          />
        </form>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-3">
        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-lg bg-[#171C18] border border-[#293029] text-zinc-400 hover:text-white transition-colors"
            title="Centre de notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-600 text-white font-bold text-[10px] min-w-4 h-4 px-1 rounded-full flex items-center justify-center animate-pulse">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown Preview */}
          {showNotifications && (
            <div className="fixed right-3 left-3 top-[68px] sm:left-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2 sm:w-96 bg-[#171C18] border border-[#293029] rounded-xl shadow-2xl p-4 z-50">
              <div className="flex items-center justify-between pb-3 border-b border-[#293029]">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-white">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-[#A3DF02]/20 text-[#A3DF02] font-semibold">
                      {unreadCount} non lues
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-xs text-zinc-400 hover:text-white flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> Tout lire
                  </button>
                )}
              </div>

              <div className="py-2 space-y-2 max-h-72 overflow-y-auto">
                {recentNotifs.length === 0 ? (
                  <p className="text-xs text-zinc-500 text-center py-4">Aucune notification en attente</p>
                ) : (
                  recentNotifs.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => {
                        setShowNotifications(false);
                        if (n.client_id) navigate(`/clients/${n.client_id}`);
                      }}
                      className="p-2.5 rounded-lg bg-black/40 hover:bg-black/70 border border-zinc-800/80 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-300">
                        <span className="text-[#A3DF02] truncate">{n.title}</span>
                        <span className="text-[10px] text-zinc-500 font-mono">
                          {n.priority === 'URGENT' ? '🔴 Urgent' : 'Étape'}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-1 line-clamp-2 leading-relaxed">{n.message}</p>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-2 border-t border-[#293029] text-center">
                <Link
                  to="/notifications"
                  onClick={() => setShowNotifications(false)}
                  className="text-xs text-[#A3DF02] hover:underline font-semibold inline-flex items-center gap-1"
                >
                  Voir le centre de notifications complet <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* User Info & Role Badge */}
        {user && (
          <div className="flex items-center gap-2 pl-2 border-l border-[#293029]">
            <div className="hidden sm:block text-right">
              <div className="text-xs font-bold text-white leading-tight">
                {user.first_name} {user.last_name}
              </div>
              <div className="text-[10px] text-zinc-400 font-medium">
                {user.role?.name || 'Collaborateur'}
              </div>
            </div>
            <div className="w-8 h-8 rounded-full bg-[#1c221e] border border-zinc-700 flex items-center justify-center font-bold text-xs text-[#A3DF02]">
              {user.first_name[0]}{user.last_name[0]}
            </div>
            <button
              onClick={logout}
              className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-950/30 transition-colors"
              title="Déconnexion"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </header>

    {/* Instagram / Facebook style live push notification toast */}
    {activeToast && (
      <div className="fixed top-20 right-3 left-3 sm:left-auto sm:right-5 sm:w-96 z-50 bg-[#171C18]/95 backdrop-blur-md border border-[#A3DF02]/60 rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.6)] p-3.5 flex items-start gap-3 animate-bounce-once">
        <img
          src="./favicon.png"
          alt="INNOVA"
          className="w-9 h-9 rounded-xl object-cover shrink-0 border border-[#A3DF02]/40"
        />
        <div
          className="flex-1 min-w-0 cursor-pointer"
          onClick={() => {
            dismissToast();
            if (activeToast.client_id) {
              navigate(`/clients/${activeToast.client_id}`);
            } else {
              navigate('/notifications');
            }
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#A3DF02] truncate">{activeToast.title}</span>
            <span className="text-[10px] font-mono text-zinc-500 shrink-0">À l'instant</span>
          </div>
          <p className="text-xs text-zinc-300 mt-0.5 line-clamp-2">{activeToast.message}</p>
        </div>
        <button
          type="button"
          onClick={dismissToast}
          className="text-zinc-500 hover:text-white p-0.5 shrink-0 cursor-pointer"
          aria-label="Fermer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    )}
    </>
  );
};

