import { EventBus } from '@core/ipc/event-bus';
import { Kernel } from '../kernel/kernel';
import { AppRuntimeService } from './app-runtime.service';

interface AppDefinition {
  id: string;
  name: string;
  entry: string;
  extensions?: string[];
}

export class AppRegistry {
  private apps: AppDefinition[] = [{ id: 'text-editor', name: 'Text Editor', entry: 'main.ts' }];

  constructor(private events: EventBus, private runtime: AppRuntimeService) {}

  init() {
    this.events.on('open-file', payload => this.openFile(payload));
  }

  registerApp(app: AppDefinition) {
    this.apps.push(app);
  }

  // --------------------------
  // Open file with appropriate app
  // --------------------------
  private async openFile({ path }: { path: string }) {
    const ext = path.includes('.') ? '.' + path.split('.').pop() : '';

    // Find app by extension
    const app =
      this.apps.find(a => a.extensions?.includes(ext)) ||
      this.apps.find(a => a.id === 'text-editor'); // fallback

    if (!app) {
      console.error('No application found to open this file: ', path);
      return;
    }

    await this.runtime.startApp(app, { path });
  }
}
