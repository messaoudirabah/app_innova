import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, Wrench, Bell, CheckSquare, Settings } from 'lucide-react';
import { useNotificationStore } from '../stores/notificationStore';
import { useAuthStore } from '../stores/authStore';
import { hasPageAccess } from '../utils/pagePermissions';

export const MobileNav: React.FC = () => {
  const { unreadCount } = useNotificationStore();
  const { user } = useAuthStore();
  const items = [
    { key: 'dashboard', to: '/', label: 'Accueil', icon: LayoutDashboard },
    { key: 'clients', to: '/clients', label: 'Clients', icon: Users },
    { key: 'maintenance', to: '/maintenance', label: 'SAV', icon: Wrench },
    { key: 'tasks', to: '/tasks', label: 'Tâches', icon: CheckSquare },
    { key: 'notifications', to: '/notifications', label: 'Alertes', icon: Bell },
    { key: 'settings', to: '/settings', label: 'Plus', icon: Settings },
  ].filter((item) => hasPageAccess(user, item.key));

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#101411]/95 backdrop-blur-md border-t border-[#293029] px-1 py-1.5 flex items-center justify-around safe-area-pb">
      {items.map((item) => {
        const Icon = item.icon;
        const isAlertes = item.to === '/notifications';
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `relative flex-1 flex flex-col items-center justify-center py-1 px-0.5 min-w-0 rounded-lg transition-colors ${
                isActive ? 'text-[#A3DF02]' : 'text-zinc-500 hover:text-zinc-300'
              }`
            }
          >
            <div className="relative">
              <Icon className="w-5 h-5" />
              {isAlertes && unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 bg-red-600 text-white font-bold text-[9px] min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center shadow-sm">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </div>
            <span className="text-[10px] font-medium mt-0.5 truncate max-w-full">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
};

