import { api } from './api';
import { Task, TaskComment, DocumentItem, DashboardStats } from '../types';

export const taskService = {
  getTasks: async (params?: { assigned_to_me?: boolean; client_id?: number; status?: string; priority?: string }) => {
    const res = await api.get<Task[]>('/tasks', { params });
    return res.data;
  },
  createTask: async (data: Partial<Task>) => {
    const res = await api.post<Task>('/tasks', data);
    return res.data;
  },
  updateTask: async (id: number, data: Partial<Task>) => {
    const res = await api.put<Task>(`/tasks/${id}`, data);
    return res.data;
  },
  addComment: async (taskId: number, comment: string) => {
    const res = await api.post<TaskComment>(`/tasks/${taskId}/comments`, { comment });
    return res.data;
  },
};

export const documentService = {
  getClientDocuments: async (clientId: number, category?: string) => {
    const res = await api.get<DocumentItem[]>(`/documents/client/${clientId}`, { params: { category } });
    return res.data;
  },
  uploadDocument: async (clientId: number, file: File, category: string = 'OTHER', projectId?: number) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('client_id', String(clientId));
    formData.append('category', category);
    if (projectId) {
      formData.append('project_id', String(projectId));
    }
    const res = await api.post<DocumentItem>('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },
  deleteDocument: async (documentId: number) => {
    const res = await api.delete(`/documents/${documentId}`);
    return res.data;
  },
};

export const dashboardService = {
  getStats: async () => {
    const res = await api.get<DashboardStats>('/dashboard/stats');
    return res.data;
  },
};

export const settingsService = {
  getCompanySettings: async () => {
    const res = await api.get('/settings/company');
    return res.data;
  },
  createBackup: async () => {
    const res = await api.post('/settings/backups');
    return res.data;
  },
  listBackups: async () => {
    const res = await api.get('/settings/backups');
    return res.data;
  },
};

