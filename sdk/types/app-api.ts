import { Signal } from '@ui/framework/reactive';
import { UIApi } from './ui-api';

export interface AppAPI {
  ipc: {
    send: (channel: string, data: any) => void;
    on: (channel: string, callback: (data: any) => void) => void;
    systemOn?: (channel: string, callback: (data: any) => void) => void;
  };

  ui: UIApi & {
    // Window management (existing)
    openWindow: (options: {
      title?: string;
      content?: any;
      width?: number;
      height?: number;
      minWidth?: number;
      minHeight?: number;
      resizable?: boolean;
      maximizable?: boolean;
      minimizable?: boolean;
    }) => { id: string; state: Signal<any> };
    updateWindowContent: (id: string, content: HTMLElement) => void;
  };

  scheduler: {
    throttle: <T extends (...args: any[]) => any>(fn: T, delay: number) => T;
    debounce: <T extends (...args: any[]) => any>(fn: T, delay: number) => T;
    scheduleTask: (callback: () => void, priority?: number) => number;
    cancelTask: (id: number) => void;
    requestAnimationFrame: (callback: () => void) => void;
    batchUpdates: (callback: () => void) => void;
    rateLimit: <T extends (...args: any[]) => any>(fn: T, limit: number) => T;
  };

  vfs: {
    readFile: (path: string) => Promise<string | Uint8Array | null>;
    writeFile: (path: string, data: string | Uint8Array) => Promise<void>;
    readdir: (path: string) => Promise<string[]>;
    stat: (path: string) => Promise<any>;
    mkdir: (path: string) => Promise<void>;
    rm: (path: string) => Promise<void>;
    rename: (oldPath: string, newName: string) => Promise<void>;
  };

  shell: {
    execute: (
      commandLine: string,
      options?: {
        cwd?: string;
        stdin?: string;
      },
    ) => Promise<{
      stdout: string;
      stderr: string;
      exitCode: number;
    }>;
    getCwd: () => string;
    setCwd: (path: string) => void;
  };

  Signal: typeof Signal;
}
