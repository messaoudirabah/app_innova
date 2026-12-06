import { api } from './api';
import { Task, TaskComment } from '../types';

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

