import type { User } from '../types';

export interface PageSectionDef {
  key: string;
  label: string;
}

export interface AppPageDef {
  key: string;
  label: string;
  path: string;
  description: string;
  sections: PageSectionDef[];
}

export const APP_PAGES: AppPageDef[] = [
  {
    key: 'dashboard',
    label: 'Tableau de bord',
    path: '/',
    description: 'Vue globale & statistiques',
    sections: [
      { key: 'overdue_alerts', label: 'Alertes Dossiers en Retard' },
      { key: 'kpis', label: 'Cartes KPI Statistiques' },
      { key: 'stage_breakdown', label: 'Répartition par Étape' },
      { key: 'recent_activity', label: 'Activité Récente' },
    ],
  },
  {
    key: 'clients',
    label: 'Clients & Workflow',
    path: '/clients',
    description: 'Liste clients, études, devis, chantiers',
    sections: [
      { key: 'create_client', label: 'Créer Nouveau Client' },
      { key: 'workflow_study', label: 'Étude Technique' },
      { key: 'workflow_quotation', label: 'Devis & Facturation' },
      { key: 'workflow_attachments', label: 'Pièces Jointes & Docs' },
      { key: 'workflow_warranty', label: 'Garantie' },
      { key: 'workflow_maintenance', label: 'Maintenance & SAV' },
      { key: 'tab_overview', label: 'Onglet Infos & Projets' },
      { key: 'tab_documents', label: 'Onglet Documents' },
      { key: 'tab_tasks', label: 'Onglet Tâches Client' },
      { key: 'tab_timeline', label: 'Onglet Historique' },
    ],
  },
  {
    key: 'maintenance',
    label: 'Maintenance & SAV',
    path: '/maintenance',
    description: 'Suivi des interventions & garanties',
    sections: [{ key: 'view_list', label: 'Liste des Interventions' }],
  },
  {
    key: 'tasks',
    label: 'Tâches Internes',
    path: '/tasks',
    description: 'Gestion des tâches équipe',
    sections: [
      { key: 'create_task', label: 'Créer / Assigner Tâche' },
      { key: 'delete_task', label: 'Supprimer Tâche' },
    ],
  },
  {
    key: 'notifications',
    label: 'Notifications',
    path: '/notifications',
    description: 'Alertes et rappels système',
    sections: [],
  },
  {
    key: 'audit',
    label: "Journal d'Audit",
    path: '/audit',
    description: 'Historique complet des actions',
    sections: [],
  },
  {
    key: 'settings',
    label: 'Paramètres',
    path: '/settings',
    description: 'Profil, sauvegardes & configuration',
    sections: [
      { key: 'company_profile', label: 'Profil Entreprise' },
      { key: 'users_management', label: 'Utilisateurs & Mots de passe' },
      { key: 'backups', label: 'Sauvegardes Base de Données' },
    ],
  },
];

export function isUserAdmin(user: User | null | undefined): boolean {
  const slug = user?.role?.slug;
  return slug === 'super_admin' || slug === 'admin';
}

export function getEffectiveAllowedPages(user: User | null | undefined): string[] {
  if (!user) return [];
  if (Array.isArray(user.allowed_pages)) {
    return user.allowed_pages;
  }
  const base = ['dashboard', 'clients', 'maintenance', 'tasks', 'notifications', 'settings'];
  if (isUserAdmin(user)) {
    base.push('audit');
  }
  return base;
}

export function getEffectivePageSections(user: User | null | undefined): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const page of APP_PAGES) {
    if (user?.page_sections && Array.isArray(user.page_sections[page.key])) {
      result[page.key] = user.page_sections[page.key];
    } else {
      result[page.key] = page.sections.map((s) => s.key);
    }
  }
  return result;
}

export function hasPageAccess(user: User | null | undefined, pageKey: string): boolean {
  if (!user) return false;
  if (pageKey === 'permissions') {
    return isUserAdmin(user);
  }
  if (Array.isArray(user.allowed_pages)) {
    return user.allowed_pages.includes(pageKey);
  }
  if (pageKey === 'audit') {
    return isUserAdmin(user);
  }
  return true;
}

export function hasSectionAccess(user: User | null | undefined, pageKey: string, sectionKey: string): boolean {
  if (!user) return false;
  if (!hasPageAccess(user, pageKey)) return false;
  if (user.page_sections && Array.isArray(user.page_sections[pageKey])) {
    return user.page_sections[pageKey].includes(sectionKey);
  }
  return true;
}

export function getFirstAllowedPath(user: User | null | undefined): string | null {
  for (const page of APP_PAGES) {
    if (hasPageAccess(user, page.key)) {
      return page.path;
    }
  }
  if (isUserAdmin(user)) return '/permissions';
  return null;
}
