import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useNotificationStore } from '../stores/notificationStore';
import {
  LayoutDashboard,
  Users,
  Wrench,
  CheckSquare,
  Bell,
  Settings,
  ShieldCheck,
  KeyRound
} from 'lucide-react';
import { hasPageAccess, isUserAdmin } from '../utils/pagePermissions';

export const Sidebar: React.FC = () => {
  const { user } = useAuthStore();
  const { unreadCount } = useNotificationStore();
  const isAdmin = isUserAdmin(user);

  const navItems = [
    { key: 'dashboard', to: '/', label: 'Tableau de bord', icon: LayoutDashboard },
    { key: 'clients', to: '/clients', label: 'Clients & Workflow', icon: Users },
    { key: 'maintenance', to: '/maintenance', label: 'Maintenance & SAV', icon: Wrench },
    { key: 'tasks', to: '/tasks', label: 'Tâches Internes', icon: CheckSquare },
    { key: 'notifications', to: '/notifications', label: 'Notifications', icon: Bell },
    { key: 'audit', to: '/audit', label: "Journal d'Audit", icon: ShieldCheck },
    { key: 'permissions', to: '/permissions', label: 'Permissions Pages', icon: KeyRound },
    { key: 'settings', to: '/settings', label: 'Paramètres', icon: Settings },
  ].filter((item) => (item.key === 'permissions' ? isAdmin : hasPageAccess(user, item.key)));

  return (
    <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-[#101411] border-r border-[#293029] p-4 h-full overflow-y-auto">
      {/* Navigation links */}
      <nav className="space-y-1 flex-1">
        <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500 font-mono">
          Espace de Travail
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#A3DF02]/10 text-[#A3DF02] border border-[#A3DF02]/30 shadow-sm'
                    : 'text-zinc-400 hover:text-white hover:bg-[#171C18]'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="flex-1">{item.label}</span>
              {item.to === '/notifications' && unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold leading-none">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer info */}
      <div className="pt-4 border-t border-[#293029] px-2 text-[11px] text-zinc-500 space-y-1">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-zinc-400">INNOVA SYSTÈME</span>
          <span className="font-mono text-[10px] text-[#A3DF02]">v1.0-dz</span>
        </div>
        <p className="text-[10px] text-zinc-600">Plateforme collaborative & gestion du cycle client</p>
      </div>
    </aside>
  );
};

