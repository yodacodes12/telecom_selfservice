import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { ToastViewport } from '../components/ui/Toast';
import {
  NotificationContext,
  type Notification,
  type NotificationTone,
} from './notification-context';

const AUTO_DISMISS_MS = 5000;

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setNotifications((list) => list.filter((n) => n.id !== id));
  }, []);

  const notify = useCallback(
    (tone: NotificationTone, title: string, message?: string) => {
      const id = nextId.current++;
      setNotifications((list) => [...list.slice(-3), { id, tone, title, message }]);
      setTimeout(() => dismiss(id), AUTO_DISMISS_MS);
    },
    [dismiss],
  );

  const value = useMemo(
    () => ({ notify, dismiss, notifications }),
    [notify, dismiss, notifications],
  );
  return (
    <NotificationContext.Provider value={value}>
      {children}
      <ToastViewport notifications={notifications} onDismiss={dismiss} />
    </NotificationContext.Provider>
  );
}
