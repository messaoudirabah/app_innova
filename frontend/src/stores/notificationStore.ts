import { create } from 'zustand';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { notificationService } from '../services/notificationService';
import { Notification } from '../types';

declare global {
  interface Window {
    electronAPI?: {
      sendNotification?: (title: string, body: string) => void;
    };
  }
}

interface NotificationState {
  unreadCount: number;
  recentNotifs: Notification[];
  activeToast: Notification | null;
  initialized: boolean;
  initPushChannels: () => Promise<void>;
  fetchNotifications: () => Promise<void>;
  markAllRead: () => Promise<void>;
  dismissToast: () => void;
}

const LAST_SEEN_KEY = 'innova_last_pushed_notif_id';

async function triggerDevicePush(notif: Notification) {
  const title = notif.title || 'INNOVA SYSTÈME';
  const body = (notif.message || '').replace(/\n/g, ' • ');

  // 1. Electron Desktop (PC) native notification
  if (window.electronAPI?.sendNotification) {
    window.electronAPI.sendNotification(title, body);
  } else if (!Capacitor.isNativePlatform() && 'Notification' in window) {
    // Web browser fallback
    if (window.Notification.permission === 'granted') {
      new window.Notification(title, { body, icon: './favicon.png' });
    } else if (window.Notification.permission === 'default') {
      window.Notification.requestPermission().then((perm) => {
        if (perm === 'granted') {
          new window.Notification(title, { body, icon: './favicon.png' });
        }
      });
    }
  }

  // 2. Android APK native notification (heads-up banner like Instagram/Facebook)
  if (Capacitor.isNativePlatform()) {
    try {
      await LocalNotifications.schedule({
        notifications: [
          {
            id: notif.id % 2147483647,
            title,
            body,
            channelId: 'innova_alerts',
            smallIcon: 'ic_stat_icon_config_sample',
            schedule: { at: new Date(Date.now() + 100) },
            extra: { clientId: notif.client_id, actionUrl: notif.action_url },
          },
        ],
      });
    } catch (e) {
      console.error('LocalNotifications schedule error:', e);
    }
  }
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  unreadCount: 0,
  recentNotifs: [],
  activeToast: null,
  initialized: false,

  initPushChannels: async () => {
    if (get().initialized) return;
    set({ initialized: true });

    if (Capacitor.isNativePlatform()) {
      try {
        await LocalNotifications.requestPermissions();
        await LocalNotifications.createChannel({
          id: 'innova_alerts',
          name: 'Alertes INNOVA SYSTÈME',
          description: 'Notifications en temps réel pour clients, devis et tâches',
          importance: 5,
          visibility: 1,
          vibration: true,
        });
      } catch (e) {
        console.error('LocalNotifications init error:', e);
      }
    } else if ('Notification' in window && window.Notification.permission === 'default') {
      window.Notification.requestPermission().catch(() => {});
    }
  },

  fetchNotifications: async () => {
    try {
      const [counts, list] = await Promise.all([
        notificationService.getUnreadCount(),
        notificationService.getNotifications(undefined, true),
      ]);
      const latestSlice = list.slice(0, 8);
      set({ unreadCount: counts.total_unread, recentNotifs: latestSlice });

      if (list.length > 0) {
        const newest = list[0];
        const lastSaved = Number(localStorage.getItem(LAST_SEEN_KEY) || '0');
        if (lastSaved === 0) {
          // First load: record current highest ID without spamming old notifications
          localStorage.setItem(LAST_SEEN_KEY, String(newest.id));
        } else if (newest.id > lastSaved) {
          const newOnes = list.filter((n) => n.id > lastSaved).slice(0, 3);
          localStorage.setItem(LAST_SEEN_KEY, String(newest.id));
          if (newOnes.length > 0) {
            set({ activeToast: newOnes[0] });
            setTimeout(() => {
              if (get().activeToast?.id === newOnes[0].id) {
                set({ activeToast: null });
              }
            }, 6000);
            for (const n of newOnes) {
              await triggerDevicePush(n);
            }
          }
        }
      }
    } catch {
      // ignore network poll errors silently
    }
  },

  markAllRead: async () => {
    await notificationService.markAllAsRead();
    set({ unreadCount: 0, recentNotifs: [], activeToast: null });
  },

  dismissToast: () => set({ activeToast: null }),
}));

