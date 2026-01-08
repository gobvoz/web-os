import { EventBus } from '@core/ipc/event-bus';
import { IPC } from '@core/ipc/types/ipc-channels.type';

export type DialogType = 'alert' | 'confirm' | 'prompt';

export interface DialogRequest {
  id: string;
  type: DialogType;
  title?: string;
  message?: string;
  defaultValue?: string | null;
  responseChannel: string;
  confirmText?: string;
  cancelText?: string;
  timeout?: number;
}

export class DialogService {
  constructor(private events: EventBus) {}

  async showAlert(message: string, title?: string) {
    return this.show('alert', { message, title });
  }

  async showConfirm(message: string, title?: string) {
    return this.show('confirm', { message, title });
  }

  async confirm(
    title: string,
    message: string,
    options?: {
      confirmText?: string;
      cancelText?: string;
      timeout?: number;
    },
  ): Promise<boolean> {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const responseChannel = `dialog:resp:${id}`;

    const req: DialogRequest = {
      id,
      type: 'confirm',
      title,
      message,
      defaultValue: null,
      responseChannel,
      confirmText: options?.confirmText || 'OK',
      cancelText: options?.cancelText || 'Cancel',
      timeout: options?.timeout,
    };

    // Emit UI request
    await this.events.emit(IPC.Dialog.Show, req, 'kernel');

    return new Promise<boolean>(resolve => {
      let timeoutHandle: NodeJS.Timeout | null = null;

      const cleanup = () => {
        if (timeoutHandle) clearTimeout(timeoutHandle);
        try {
          this.events.off(responseChannel, handler as any);
        } catch {}
      };

      const handler = (payload: any) => {
        cleanup();
        resolve(payload === true);
      };

      this.events.on(responseChannel, handler as any, 'kernel');

      // Setup timeout if specified
      if (options?.timeout) {
        timeoutHandle = setTimeout(() => {
          cleanup();
          resolve(false);
        }, options.timeout);
      }
    });
  }

  async showPrompt(message: string, defaultValue?: string | null, title?: string) {
    return this.show('prompt', { message, defaultValue: defaultValue ?? null, title });
  }

  private async show(type: DialogType, opts: Partial<DialogRequest>): Promise<any> {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const responseChannel = `dialog:resp:${id}`;

    const req: DialogRequest = {
      id,
      type,
      title: opts.title,
      message: opts.message,
      defaultValue: opts.defaultValue ?? null,
      responseChannel,
    };

    // Emit UI request
    await this.events.emit(IPC.Dialog.Show, req, 'kernel');

    return new Promise(resolve => {
      const handler = (payload: any) => {
        try {
          this.events.off(responseChannel, handler as any);
        } catch {}
        resolve(payload);
      };
      this.events.on(responseChannel, handler as any, 'kernel');
    });
  }
}
