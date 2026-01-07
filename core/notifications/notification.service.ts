import { EventBus } from '@core/ipc/event-bus';
import { IPC } from '@core/ipc/types/ipc-channels.type';

export type NotificationLevel = 'info' | 'warn' | 'error' | 'success';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  level: NotificationLevel;
  timestamp: number;
}

export class NotificationService {
  private items: NotificationItem[] = [];

  constructor(private events: EventBus) {}

  notify(title: string, message: string, level: NotificationLevel = 'info') {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const item: NotificationItem = {
      id,
      title,
      message,
      level,
      timestamp: Date.now(),
    };

    this.items.push(item);

    // Emit an event so UIs can show notifications
    try {
      this.events.emit(IPC.Notification.New, item, 'kernel');
    } catch {
      // best-effort emit; ignore errors
    }

    return item;
  }

  getAll() {
    return [...this.items];
  }

  clear() {
    this.items = [];
  }
}
