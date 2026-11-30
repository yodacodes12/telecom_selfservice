import { createContext } from 'react';

export type NotificationTone = 'success' | 'error' | 'info' | 'warning';

export interface Notification {
  id: number;
  tone: NotificationTone;
  title: string;
  message?: string;
}

export interface NotificationContextValue {
  notify: (tone: NotificationTone, title: string, message?: string) => void;
  dismiss: (id: number) => void;
  notifications: Notification[];
}

export const NotificationContext = createContext<NotificationContextValue | null>(null);
