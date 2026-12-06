import { api } from './api';
import { Notification, IgnoredClient } from '../types';

export const notificationService = {
  getNotifications: async (category?: string, unreadOnly?: boolean) => {
    const res = await api.get<Notification[]>('/notifications', {
      params: { category, unread_only: unreadOnly },
    });
    return res.data;
  },

  getUnreadCount: async () => {
    const res = await api.get<{
      total_unread: number;
      workflow_unread: number;
      task_unread: number;
      urgent_count: number;
    }>('/notifications/unread-count');
    return res.data;
  },

  markAsRead: async (id: number) => {
    const res = await api.post(`/notifications/${id}/read`);
    return res.data;
  },

  markAllAsRead: async () => {
    const res = await api.post('/notifications/read-all');
    return res.data;
  },

  // Ignored client notification system
  ignoreClient: async (clientId: number) => {
    const res = await api.post(`/notifications/ignore-client/${clientId}`);
    return res.data;
  },

  unignoreClient: async (clientId: number) => {
    const res = await api.delete(`/notifications/ignore-client/${clientId}`);
    return res.data;
  },

  getIgnoredClients: async () => {
    const res = await api.get<IgnoredClient[]>('/notifications/ignored-clients');
    return res.data;
  },
};

