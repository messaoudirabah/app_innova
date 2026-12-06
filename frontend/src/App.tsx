import React, { useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import { MainLayout } from './layouts/MainLayout';
import { Login } from './features/auth/Login';
import { Dashboard } from './features/dashboard/Dashboard';
import { ClientList } from './features/clients/ClientList';
import { ClientProfile } from './features/clients/ClientProfile';
import { MaintenanceOverview } from './features/workflow/MaintenanceOverview';
import { TaskList } from './features/tasks/TaskList';
import { NotificationCenter } from './features/notifications/NotificationCenter';
import { Settings } from './features/settings/Settings';
import { AuditTrail } from './features/audit/AuditTrail';
import { PagePermissions } from './features/permissions/PagePermissions';
import { getFirstAllowedPath, hasPageAccess } from './utils/pagePermissions';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0B0F0C] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#A3DF02] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

const PageGuard: React.FC<{ pageKey: string; children: React.ReactNode }> = ({ pageKey, children }) => {
  const { user } = useAuthStore();
  if (!hasPageAccess(user, pageKey)) {
    const fallback = getFirstAllowedPath(user);
    if (fallback && fallback !== window.location.hash.replace(/^#/, '')) {
      return <Navigate to={fallback} replace />;
    }
    return (
      <div className="p-8 text-center text-zinc-400">
        Accès non autorisé à cette page. Contactez votre administrateur.
      </div>
    );
  }
  return <>{children}</>;
};

export const App: React.FC = () => {
  const { initAuth } = useAuthStore();

  useEffect(() => {
    initAuth();
  }, []);

  return (
    <HashRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<PageGuard pageKey="dashboard"><Dashboard /></PageGuard>} />
          <Route path="/clients" element={<PageGuard pageKey="clients"><ClientList /></PageGuard>} />
          <Route path="/clients/:id" element={<PageGuard pageKey="clients"><ClientProfile /></PageGuard>} />
          <Route path="/maintenance" element={<PageGuard pageKey="maintenance"><MaintenanceOverview /></PageGuard>} />
          <Route path="/tasks" element={<PageGuard pageKey="tasks"><TaskList /></PageGuard>} />
          <Route path="/notifications" element={<PageGuard pageKey="notifications"><NotificationCenter /></PageGuard>} />
          <Route path="/settings" element={<PageGuard pageKey="settings"><Settings /></PageGuard>} />
          <Route path="/audit" element={<PageGuard pageKey="audit"><AuditTrail /></PageGuard>} />
          <Route path="/permissions" element={<PageGuard pageKey="permissions"><PagePermissions /></PageGuard>} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
};

export default App;
