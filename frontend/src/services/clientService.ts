import { api } from './api';
import { Client, ClientDetail, Project, WorkflowOverview } from '../types';

export const clientService = {
  getClients: async (params?: { q?: string; status?: string; wilaya?: string; is_archived?: boolean }) => {
    const res = await api.get<Client[]>('/clients', { params });
    return res.data;
  },

  getClient: async (id: number) => {
    const res = await api.get<ClientDetail>(`/clients/${id}`);
    return res.data;
  },

  getClientWorkflow: async (id: number, projectId?: number) => {
    const res = await api.get<WorkflowOverview>(`/clients/${id}/workflow`, {
      params: projectId ? { project_id: projectId } : undefined,
    });
    return res.data;
  },

  createClient: async (data: Partial<Client>) => {
    const res = await api.post<Client>('/clients', data);
    return res.data;
  },

  updateClient: async (id: number, data: Partial<Client>) => {
    const res = await api.put<Client>(`/clients/${id}`, data);
    return res.data;
  },

  deleteClient: async (id: number) => {
    const res = await api.delete<{ status: string; message: string }>(`/clients/${id}`);
    return res.data;
  },

  toggleArchive: async (id: number) => {
    const res = await api.post<{ status: string; is_archived: boolean }>(`/clients/${id}/archive`);
    return res.data;
  },

  createProject: async (clientId: number, data: { title: string; description?: string }) => {
    const res = await api.post<Project>(`/clients/${clientId}/projects`, data);
    return res.data;
  },

  updateProject: async (projectId: number, data: { title?: string; description?: string; status?: string }) => {
    const res = await api.put<Project>(`/clients/projects/${projectId}`, data);
    return res.data;
  },

  deleteProject: async (projectId: number) => {
    const res = await api.delete<{ status: string; message: string }>(`/clients/projects/${projectId}`);
    return res.data;
  },

  downloadCsvUrl: () => `${api.defaults.baseURL}/reports/clients/csv`,
  downloadPdfReportUrl: (clientId: number) => `${api.defaults.baseURL}/reports/pdf/client-summary/${clientId}`,
};

