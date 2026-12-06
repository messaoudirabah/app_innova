import React, { useState, useEffect } from 'react';
import { settingsService } from '../../services/dashboardService';
import { notificationService } from '../../services/notificationService';
import { api } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import { hasSectionAccess } from '../../utils/pagePermissions';
import { IgnoredClient } from '../../types';
import {
  Settings as SettingsIcon,
  Building,
  BellOff,
  Bell,
  Database,
  Clock,
  CheckCircle,
  Users,
  Eye,
  EyeOff,
  UserPlus,
  KeyRound
} from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export const Settings: React.FC = () => {
  const { user } = useAuthStore();
  const isSuperAdmin = user?.role?.slug === 'super_admin';

  const [company, setCompany] = useState<any>(null);
  const [ignoredClients, setIgnoredClients] = useState<IgnoredClient[]>([]);
  const [backups, setBackups] = useState<any[]>([]);
  const [backingUp, setBackingUp] = useState(false);
  const [backupSuccess, setBackupSuccess] = useState<string | null>(null);

  // Super Admin user credentials management
  const [userCredentials, setUserCredentials] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [visiblePasswords, setVisiblePasswords] = useState<Record<number, boolean>>({});
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newUser, setNewUser] = useState({
    first_name: '',
    last_name: '',
    username: '',
    email: '',
    phone: '',
    role_id: '',
    password: '',
  });
  const [userMsg, setUserMsg] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const comp = await settingsService.getCompanySettings();
      setCompany(comp);

      const ignored = await notificationService.getIgnoredClients();
      setIgnoredClients(ignored);

      const bks = await settingsService.listBackups();
      setBackups(bks);

      if (isSuperAdmin) {
        const [credsRes, rolesRes] = await Promise.all([
          api.get('/users/credentials'),
          api.get('/users/roles'),
        ]);
        setUserCredentials(credsRes.data);
        setRoles(rolesRes.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData();
  }, [isSuperAdmin]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserMsg(null);
    try {
      await api.post('/users', {
        ...newUser,
        role_id: Number(newUser.role_id),
      });
      setNewUser({
        first_name: '',
        last_name: '',
        username: '',
        email: '',
        phone: '',
        role_id: '',
        password: '',
      });
      setShowCreateUser(false);
      setUserMsg('Compte créé avec succès.');
      loadData();
    } catch (err: any) {
      setUserMsg(err.response?.data?.detail || 'Erreur lors de la création du compte.');
    }
  };

  const handleResetPassword = async (userId: number, username: string) => {
    const newPassword = window.prompt(`Nouveau mot de passe pour "${username}" :`);
    if (!newPassword || !newPassword.trim()) return;
    try {
      await api.put(`/users/${userId}`, { password: newPassword.trim() });
      setUserMsg(`Mot de passe mis à jour pour ${username}.`);
      loadData();
    } catch (err: any) {
      setUserMsg(err.response?.data?.detail || 'Erreur lors de la mise à jour.');
    }
  };

  const handleReenableNotification = async (clientId: number) => {
    try {
      await notificationService.unignoreClient(clientId);
      setIgnoredClients(ignoredClients.filter((c) => c.client_id !== clientId));
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateBackup = async () => {
    setBackingUp(true);
    setBackupSuccess(null);
    try {
      const res = await settingsService.createBackup();
      if (res.status === 'success') {
        setBackupSuccess(`Sauvegarde réussie : ${res.filename} (${(res.size_bytes / 1024).toFixed(0)} Ko)`);
        const bks = await settingsService.listBackups();
        setBackups(bks);
      }
    } catch (e) {
      console.error(e);
      alert('Erreur lors de la sauvegarde.');
    } finally {
      setBackingUp(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="bg-[#171C18] border border-[#293029] p-5 rounded-2xl shadow-sm">
        <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
          <SettingsIcon className="w-5 h-5 text-[#A3DF02]" />
          Paramètres Système & Configuration Entreprise
        </h1>
        <p className="text-xs text-zinc-400 mt-0.5">
          Gestion des notifications ignorées, sauvegardes de la base et délais de workflow
        </p>
      </div>

      {/* Super Admin Only: Users & Credentials */}
      {isSuperAdmin && hasSectionAccess(user, 'settings', 'users_management') && (
        <div className="bg-[#171C18] border border-[#293029] rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-[#293029]">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-[#A3DF02]" />
              <div>
                <h2 className="text-sm font-bold text-white">Comptes Utilisateurs & Identifiants (Super Admin)</h2>
                <p className="text-xs text-zinc-400">
                  Seul le Super Administrateur peut consulter les identifiants, mots de passe et créer des comptes.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateUser((v) => !v)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202] flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              {showCreateUser ? 'Annuler' : 'Nouvel Utilisateur'}
            </button>
          </div>

          {userMsg && (
            <div className="p-3 rounded-xl bg-[#A3DF02]/10 border border-[#A3DF02]/30 text-[#A3DF02] text-xs">
              {userMsg}
            </div>
          )}

          {showCreateUser && (
            <form onSubmit={handleCreateUser} className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#101411] p-4 rounded-xl border border-[#293029]">
              <input
                required
                placeholder="Prénom"
                value={newUser.first_name}
                onChange={(e) => setNewUser({ ...newUser, first_name: e.target.value })}
                className="bg-[#171C18] border border-[#293029] rounded-lg px-3 py-2 text-xs text-white"
              />
              <input
                required
                placeholder="Nom"
                value={newUser.last_name}
                onChange={(e) => setNewUser({ ...newUser, last_name: e.target.value })}
                className="bg-[#171C18] border border-[#293029] rounded-lg px-3 py-2 text-xs text-white"
              />
              <input
                required
                placeholder="Identifiant (username)"
                value={newUser.username}
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                className="bg-[#171C18] border border-[#293029] rounded-lg px-3 py-2 text-xs text-white font-mono"
              />
              <input
                required
                type="email"
                placeholder="Email"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                className="bg-[#171C18] border border-[#293029] rounded-lg px-3 py-2 text-xs text-white"
              />
              <input
                placeholder="Téléphone"
                value={newUser.phone}
                onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
                className="bg-[#171C18] border border-[#293029] rounded-lg px-3 py-2 text-xs text-white"
              />
              <select
                required
                value={newUser.role_id}
                onChange={(e) => setNewUser({ ...newUser, role_id: e.target.value })}
                className="bg-[#171C18] border border-[#293029] rounded-lg px-3 py-2 text-xs text-white"
              >
                <option value="">-- Sélectionner un rôle --</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
              <input
                required
                type="text"
                placeholder="Mot de passe initial"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="sm:col-span-2 bg-[#171C18] border border-[#293029] rounded-lg px-3 py-2 text-xs text-white font-mono"
              />
              <button
                type="submit"
                className="sm:col-span-2 py-2 rounded-lg text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202] cursor-pointer"
              >
                Créer le compte utilisateur
              </button>
            </form>
          )}

          <div className="space-y-2">
            {userCredentials.map((u) => {
              const isVisible = !!visiblePasswords[u.id];
              return (
                <div
                  key={u.id}
                  className="bg-[#101411] border border-[#293029] p-3 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-white">{u.first_name} {u.last_name}</span>
                      <span className="px-2 py-0.5 rounded bg-[#A3DF02]/15 text-[#A3DF02] text-[10px] font-semibold">
                        {u.role?.name || 'Utilisateur'}
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-400 font-mono mt-1">
                      Identifiant: <span className="text-white">{u.username}</span> | Email: {u.email}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="bg-[#171C18] border border-[#293029] px-2.5 py-1.5 rounded-lg font-mono text-[11px] text-zinc-200 flex items-center gap-2">
                      <span>{isVisible ? (u.admin_visible_password || '—') : '••••••••'}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setVisiblePasswords((prev) => ({ ...prev, [u.id]: !prev[u.id] }))
                        }
                        className="text-zinc-400 hover:text-[#A3DF02] cursor-pointer"
                        title={isVisible ? 'Masquer' : 'Afficher le mot de passe'}
                      >
                        {isVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleResetPassword(u.id, u.username)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#171C18] border border-[#293029] hover:border-[#A3DF02] text-zinc-300 text-[11px] flex items-center gap-1 cursor-pointer"
                    >
                      <KeyRound className="w-3 h-3" />
                      Modifier
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Section 20: Ignored Clients Notification Center */}
      <div className="bg-[#171C18] border border-[#293029] rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-[#293029]">
          <BellOff className="w-5 h-5 text-amber-400" />
          <div>
            <h2 className="text-sm font-bold text-white">Clients dont les alertes sont ignorées</h2>
            <p className="text-xs text-zinc-400">
              Vous ne recevez plus les notifications automatiques pour ces clients. Vous pouvez les réactiver à tout moment.
            </p>
          </div>
        </div>

        {ignoredClients.length === 0 ? (
          <p className="text-xs text-zinc-500 py-3">
            Vous n'avez ignoré aucun client. Toutes les alertes du workflow vous sont transmises normalement.
          </p>
        ) : (
          <div className="space-y-2">
            {ignoredClients.map((item) => (
              <div
                key={item.id}
                className="bg-[#101411] border border-[#293029] p-3 rounded-xl flex items-center justify-between text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#A3DF02]">{item.client_code}</span>
                    <span className="font-semibold text-white">{item.company_name}</span>
                  </div>
                  <span className="text-[10px] text-zinc-500">
                    Ignoré depuis le {format(new Date(item.ignored_since), 'dd/MM/yyyy HH:mm', { locale: fr })}
                  </span>
                </div>

                <button
                  onClick={() => handleReenableNotification(item.client_id)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-black bg-[#A3DF02] hover:bg-[#8ec202] flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5" />
                  Réactiver les notifications
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Section 46: Company Profile Settings */}
      {company && hasSectionAccess(user, 'settings', 'company_profile') && (
        <div className="bg-[#171C18] border border-[#293029] rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#293029]">
            <Building className="w-5 h-5 text-[#A3DF02]" />
            <div>
              <h2 className="text-sm font-bold text-white">Profil & Identifiants Entreprise</h2>
              <p className="text-xs text-zinc-400">Mentions légales imprimées sur les devis et fiches d'attachement</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="bg-[#101411] p-3 rounded-xl border border-[#293029] space-y-1">
              <span className="text-zinc-500 text-[10px] uppercase font-mono">Raison Sociale</span>
              <p className="text-white font-bold">{company.company_name}</p>
            </div>

            <div className="bg-[#101411] p-3 rounded-xl border border-[#293029] space-y-1">
              <span className="text-zinc-500 text-[10px] uppercase font-mono">Adresse</span>
              <p className="text-white font-semibold">{company.address}</p>
            </div>

            <div className="bg-[#101411] p-3 rounded-xl border border-[#293029] space-y-1">
              <span className="text-zinc-500 text-[10px] uppercase font-mono">Téléphone / Contact</span>
              <p className="text-white font-mono">{company.phone} / {company.email}</p>
            </div>

            <div className="bg-[#101411] p-3 rounded-xl border border-[#293029] space-y-1">
              <span className="text-zinc-500 text-[10px] uppercase font-mono">Identifiants Légaux</span>
              <p className="text-white font-mono">NIF: {company.nif} | RC: {company.rc}</p>
            </div>
          </div>
        </div>
      )}

      {/* Section 43: Workflow Deadlines */}
      {company?.deadlines && (
        <div className="bg-[#171C18] border border-[#293029] rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#293029]">
            <Clock className="w-5 h-5 text-[#A3DF02]" />
            <div>
              <h2 className="text-sm font-bold text-white">Délais Maximaux par Étape de Workflow</h2>
              <p className="text-xs text-zinc-400">Déclencheurs d'alertes automatiques et escalations</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-[#101411] p-3 rounded-xl border border-[#293029]">
              <span className="text-zinc-400 text-[11px] block">Étude Technique</span>
              <span className="text-white font-bold font-mono text-base">{company.deadlines.etude_days} jours</span>
            </div>
            <div className="bg-[#101411] p-3 rounded-xl border border-[#293029]">
              <span className="text-zinc-400 text-[11px] block">Émission Devis</span>
              <span className="text-white font-bold font-mono text-base">{company.deadlines.devis_days} jour</span>
            </div>
            <div className="bg-[#101411] p-3 rounded-xl border border-[#293029]">
              <span className="text-zinc-400 text-[11px] block">Décision Client</span>
              <span className="text-white font-bold font-mono text-base">{company.deadlines.decision_days} jours</span>
            </div>
            <div className="bg-[#101411] p-3 rounded-xl border border-[#293029]">
              <span className="text-zinc-400 text-[11px] block">Attachement</span>
              <span className="text-white font-bold font-mono text-base">{company.deadlines.attachement_days} jours</span>
            </div>
            <div className="bg-[#101411] p-3 rounded-xl border border-[#293029]">
              <span className="text-zinc-400 text-[11px] block">Devis Final</span>
              <span className="text-white font-bold font-mono text-base">{company.deadlines.devis_final_days} jours</span>
            </div>
            <div className="bg-[#101411] p-3 rounded-xl border border-[#293029]">
              <span className="text-zinc-400 text-[11px] block">Travaux Chantier</span>
              <span className="text-white font-bold font-mono text-base">{company.deadlines.travaux_days} jours</span>
            </div>
          </div>
        </div>
      )}

      {/* Section 39: Automated Database Backups */}
      {hasSectionAccess(user, 'settings', 'backups') && (
      <div className="bg-[#171C18] border border-[#293029] rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-[#293029]">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-[#A3DF02]" />
            <div>
              <h2 className="text-sm font-bold text-white">Sauvegarde & Restauration de la Base de Données</h2>
              <p className="text-xs text-zinc-400">Instantanés point-in-time de l'ensemble des données et fichiers</p>
            </div>
          </div>

          <button
            onClick={handleCreateBackup}
            disabled={backingUp}
            className="px-4 py-2 rounded-xl text-xs font-bold text-black bg-[#A3DF02] hover:bg-[#8ec202] disabled:opacity-50 flex items-center gap-1.5 shadow-md shadow-[#A3DF02]/20 cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" />
            {backingUp ? 'Sauvegarde en cours...' : 'Créer une sauvegarde maintenant'}
          </button>
        </div>

        {backupSuccess && (
          <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{backupSuccess}</span>
          </div>
        )}

        <div className="space-y-2 pt-2">
          <span className="text-[11px] font-mono text-zinc-500 uppercase tracking-wider block">
            Historique des sauvegardes récentes ({backups.length})
          </span>
          {backups.length === 0 ? (
            <p className="text-xs text-zinc-500">Aucune sauvegarde archivée pour l'instant.</p>
          ) : (
            backups.map((b) => (
              <div
                key={b.filename}
                className="bg-[#101411] border border-[#293029] p-3 rounded-xl flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-mono font-bold text-white">{b.filename}</span>
                  <div className="text-[10px] text-zinc-500 mt-0.5">
                    Créée le {format(new Date(b.created_at), 'dd/MM/yyyy à HH:mm:ss', { locale: fr })}
                  </div>
                </div>
                <span className="font-mono text-zinc-300 text-xs bg-[#171C18] px-2.5 py-1 rounded border border-[#293029]">
                  {(b.size_bytes / 1024).toFixed(0)} Ko
                </span>
              </div>
            ))
          )}
        </div>
      </div>
      )}
    </div>
  );
};

