export interface User {
  id: number;
  first_name: string;
  last_name: string;
  username: string;
  email: string;
  phone?: string;
  role_id: number;
  allowed_pages?: string[] | null;
  page_sections?: Record<string, string[]> | null;
  avatar?: string;
  active: boolean;
  created_at: string;
  last_login?: string;
  role?: {
    id: number;
    name: string;
    slug: string;
    description?: string;
    permissions: string[];
  };
}

export interface Client {
  id: number;
  code: string;
  company_name: string;
  contact_person?: string;
  phone: string;
  secondary_phone?: string;
  email?: string;
  address?: string;
  city?: string;
  wilaya?: string;
  nif?: string;
  nis?: string;
  rc?: string;
  business_activity?: string;
  notes?: string;
  assigned_user_id?: number;
  assigned_user_name?: string;
  status: string;
  active: boolean;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
  current_stage?: string;
  next_action?: string;
  is_overdue?: boolean;
}

export interface ClientDetail extends Client {
  projects: Project[];
  is_ignored_by_current_user: boolean;
}

export interface Project {
  id: number;
  code: string;
  client_id: number;
  title: string;
  description?: string;
  current_stage: string;
  stage_deadline?: string;
  status: string;
  responsible_user_id?: number;
  created_at: string;
  updated_at: string;
}

export interface StageProgressItem {
  stage_key: string;
  stage_label: string;
  state: 'COMPLETED' | 'CURRENT' | 'PENDING' | 'REFUSED';
  date_achieved?: string;
  responsible?: string;
}

export interface WorkflowOverview {
  client_id: number;
  client_code: string;
  company_name: string;
  project_id: number;
  project_code: string;
  current_stage: string;
  current_stage_label: string;
  responsible_user_id?: number;
  responsible_user_name?: string;
  next_action_required: string;
  deadline?: string;
  is_overdue: boolean;
  stages: StageProgressItem[];
}

export interface StudyNote {
  id: number;
  study_id: number;
  user_id: number;
  user_name?: string;
  content: string;
  created_at: string;
}

export interface Study {
  id: number;
  project_id: number;
  client_id: number;
  title: string;
  responsible_user_id?: number;
  responsible_user_name?: string;
  technical_info?: string;
  client_requirements?: string;
  problems_identified?: string;
  proposed_solution?: string;
  measurements?: string;
  equipment_required?: string;
  estimated_duration?: string;
  estimated_cost: number;
  status: string;
  created_at: string;
  updated_at: string;
  notes: StudyNote[];
}

export interface QuotationDecision {
  id: number;
  quotation_id: number;
  decision: 'ACCEPTE' | 'REFUSE';
  reason?: string;
  custom_reason?: string;
  user_id: number;
  user_name?: string;
  decided_at: string;
}

export interface Quotation {
  id: number;
  quotation_number: string;
  project_id: number;
  client_id: number;
  responsible_user_id?: number;
  responsible_user_name?: string;
  version: number;
  amount: number;
  currency: string;
  document_url?: string;
  notes?: string;
  status: 'EN_ATTENTE' | 'ACCEPTE' | 'REFUSE' | 'HISTORIQUE';
  created_at: string;
  updated_at: string;
  decision?: QuotationDecision;
}

export interface AttachmentRecord {
  id: number;
  attachment_number: string;
  project_id: number;
  client_id: number;
  responsible_user_id?: number;
  responsible_user_name?: string;
  description?: string;
  amount: number;
  document_url?: string;
  signed_document_url?: string;
  notes?: string;
  status: string;
  created_at: string;
}

export interface FinalQuotation {
  id: number;
  final_number: string;
  project_id: number;
  client_id: number;
  responsible_user_id?: number;
  responsible_user_name?: string;
  version: number;
  amount: number;
  document_url?: string;
  notes?: string;
  created_at: string;
}

export interface Warranty {
  id: number;
  project_id: number;
  client_id: number;
  responsible_user_id?: number;
  responsible_user_name?: string;
  start_date: string;
  end_date: string;
  duration_months: number;
  conditions?: string;
  document_url?: string;
  notes?: string;
  created_at: string;
  remaining_days: number;
  warranty_status: 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED';
}

export interface MaintenanceIntervention {
  id: number;
  code: string;
  project_id: number;
  client_id: number;
  technician_user_id?: number;
  technician_name?: string;
  intervention_date: string;
  intervention_type: string;
  problem_reported?: string;
  diagnosis?: string;
  work_performed?: string;
  equipment_affected?: string;
  parts_replaced?: string;
  materials_used?: string;
  duration_hours: number;
  status: 'PLANIFIEE' | 'EN_COURS' | 'TERMINEE' | 'ANNULEE';
  before_photos: string[];
  after_photos: string[];
  report_document_url?: string;
  technician_notes?: string;
  client_notes?: string;
  next_maintenance_date?: string;
  created_at: string;
  updated_at: string;
}

export interface TaskComment {
  id: number;
  task_id: number;
  user_id: number;
  user_name?: string;
  comment: string;
  created_at: string;
}

export interface Task {
  id: number;
  title: string;
  description?: string;
  client_id?: number;
  client_name?: string;
  project_id?: number;
  assigned_user_id?: number;
  assigned_user_name?: string;
  creator_user_id: number;
  creator_user_name?: string;
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  due_date?: string;
  status: 'A_FAIRE' | 'EN_COURS' | 'TERMINE' | 'ANNULE';
  created_at: string;
  updated_at: string;
  comments: TaskComment[];
}

export interface Notification {
  id: number;
  title: string;
  message: string;
  type: 'WORKFLOW' | 'TASK' | 'MAINTENANCE' | 'DOCUMENT' | 'SYSTEM';
  priority: 'NORMAL' | 'IMPORTANT' | 'URGENT';
  client_id?: number;
  client_name?: string;
  project_id?: number;
  creator_user_id?: number;
  creator_name?: string;
  action_url?: string;
  is_read: boolean;
  read_at?: string;
  created_at: string;
}

export interface IgnoredClient {
  id: number;
  client_id: number;
  client_code: string;
  company_name: string;
  ignored_since: string;
}

export interface DocumentItem {
  id: number;
  original_filename: string;
  stored_filename: string;
  file_path: string;
  mime_type: string;
  file_size: number;
  category: string;
  client_id: number;
  project_id?: number;
  uploader_user_id: number;
  uploader_name?: string;
  version: number;
  created_at: string;
  download_url: string;
}

export interface ActivityLog {
  id: number;
  client_id: number;
  project_id?: number;
  user_id?: number;
  user_name: string;
  action: string;
  description: string;
  metadata_json?: Record<string, any>;
  created_at: string;
}

export interface DashboardStats {
  clients: {
    total: number;
    nouveaux: number;
    actifs: number;
    archives: number;
  };
  projects: {
    total: number;
    actifs: number;
    termines: number;
    en_retard: number;
  };
  quotations: {
    total: number;
    en_attente: number;
    acceptes: number;
    refuses: number;
    taux_acceptation_pct: number;
    montant_total_accepte: number;
  };
  maintenance: {
    total: number;
    planifiees: number;
    en_cours: number;
    terminees: number;
    en_retard: number;
  };
  warranty: {
    total: number;
    actives: number;
    bientot_expirees: number;
    expirees: number;
  };
  tasks: {
    total: number;
    assignees_a_moi: number;
    urgentes: number;
    en_retard: number;
    terminees: number;
  };
  pipeline_stages: Record<string, number>;
  recent_activities: ActivityLog[];
  urgent_alerts: Notification[];
}
