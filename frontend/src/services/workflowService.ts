import { api } from './api';
import {
  Study,
  StudyNote,
  Quotation,
  AttachmentRecord,
  FinalQuotation,
  Warranty,
  MaintenanceIntervention,
  ActivityLog
} from '../types';

export const workflowService = {
  // Study (Stage 2)
  getStudy: async (clientId: number, projectId?: number) => {
    const res = await api.get<Study | null>(`/clients/${clientId}/study`, {
      params: projectId ? { project_id: projectId } : undefined,
    });
    return res.data;
  },
  startStudy: async (clientId: number, data: Partial<Study>, projectId?: number) => {
    const res = await api.post<Study>(`/clients/${clientId}/study`, data, {
      params: projectId ? { project_id: projectId } : undefined,
    });
    return res.data;
  },
  updateStudy: async (clientId: number, data: Partial<Study>, projectId?: number) => {
    const res = await api.put<Study>(`/clients/${clientId}/study`, data, {
      params: projectId ? { project_id: projectId } : undefined,
    });
    return res.data;
  },
  addStudyNote: async (clientId: number, content: string, projectId?: number) => {
    const res = await api.post<StudyNote>(`/clients/${clientId}/study/notes`, { content }, {
      params: projectId ? { project_id: projectId } : undefined,
    });
    return res.data;
  },

  // Quotation (Stages 3 & 4)
  getQuotations: async (clientId: number, projectId?: number) => {
    const res = await api.get<Quotation[]>(`/clients/${clientId}/quotations`, {
      params: projectId ? { project_id: projectId } : undefined,
    });
    return res.data;
  },
  createQuotation: async (clientId: number, data: { amount: number; notes?: string; document_url?: string; currency?: string }, projectId?: number) => {
    const res = await api.post<Quotation>(`/clients/${clientId}/quotations`, data, {
      params: projectId ? { project_id: projectId } : undefined,
    });
    return res.data;
  },
  updateQuotation: async (quotationId: number, data: { amount?: number; notes?: string; document_url?: string; currency?: string }) => {
    const res = await api.put<Quotation>(`/quotations/${quotationId}`, data);
    return res.data;
  },
  deleteQuotation: async (quotationId: number) => {
    const res = await api.delete<{ status: string; message: string }>(`/quotations/${quotationId}`);
    return res.data;
  },
  recordQuotationDecision: async (quotationId: number, decision: 'ACCEPTE' | 'REFUSE', reason?: string, custom_reason?: string) => {
    const res = await api.post<Quotation>(`/quotations/${quotationId}/decision`, {
      decision,
      reason,
      custom_reason,
    });
    return res.data;
  },

  // Attachment (Stage 5)
  getAttachment: async (clientId: number, projectId?: number) => {
    const res = await api.get<AttachmentRecord | null>(`/clients/${clientId}/attachment`, {
      params: projectId ? { project_id: projectId } : undefined,
    });
    return res.data;
  },
  createAttachment: async (clientId: number, data: Partial<AttachmentRecord>, projectId?: number) => {
    const res = await api.post<AttachmentRecord>(`/clients/${clientId}/attachment`, data, {
      params: projectId ? { project_id: projectId } : undefined,
    });
    return res.data;
  },

  // Final Quotation (Stage 6)
  getFinalQuotation: async (clientId: number, projectId?: number) => {
    const res = await api.get<FinalQuotation | null>(`/clients/${clientId}/final-quotation`, {
      params: projectId ? { project_id: projectId } : undefined,
    });
    return res.data;
  },
  createFinalQuotation: async (clientId: number, data: Partial<FinalQuotation>, projectId?: number) => {
    const res = await api.post<FinalQuotation>(`/clients/${clientId}/final-quotation`, data, {
      params: projectId ? { project_id: projectId } : undefined,
    });
    return res.data;
  },

  // Warranty (Stage 8)
  getWarranty: async (clientId: number, projectId?: number) => {
    const res = await api.get<Warranty | null>(`/clients/${clientId}/warranty`, {
      params: projectId ? { project_id: projectId } : undefined,
    });
    return res.data;
  },
  activateWarranty: async (clientId: number, data: Partial<Warranty>, projectId?: number) => {
    const res = await api.post<Warranty>(`/clients/${clientId}/warranty`, data, {
      params: projectId ? { project_id: projectId } : undefined,
    });
    return res.data;
  },

  // Maintenance (Stage 9)
  getMaintenances: async (clientId: number, projectId?: number) => {
    const res = await api.get<MaintenanceIntervention[]>(`/clients/${clientId}/maintenance`, {
      params: projectId ? { project_id: projectId } : undefined,
    });
    return res.data;
  },
  getAllMaintenances: async () => {
    const res = await api.get<MaintenanceIntervention[]>('/maintenance');
    return res.data;
  },
  createMaintenance: async (clientId: number, data: Partial<MaintenanceIntervention>, projectId?: number) => {
    const res = await api.post<MaintenanceIntervention>(`/clients/${clientId}/maintenance`, data, {
      params: projectId ? { project_id: projectId } : undefined,
    });
    return res.data;
  },
  updateMaintenance: async (id: number, data: Partial<MaintenanceIntervention>) => {
    const res = await api.put<MaintenanceIntervention>(`/maintenance/${id}`, data);
    return res.data;
  },
  deleteMaintenance: async (id: number) => {
    const res = await api.delete<{ status: string; message: string }>(`/maintenance/${id}`);
    return res.data;
  },

  // Activity Timeline
  getClientTimeline: async (clientId: number) => {
    const res = await api.get<ActivityLog[]>(`/clients/${clientId}/timeline`);
    return res.data;
  },
};

