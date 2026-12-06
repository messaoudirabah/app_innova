import { api } from './api';
import { DocumentItem } from '../types';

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

