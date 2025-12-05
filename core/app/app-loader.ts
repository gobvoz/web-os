import { AppDefinition } from './app-definition';

export class AppLoader {
  async load(def: AppDefinition): Promise<(api: any) => void> {
    const module = await import(/* @vite-ignore */ def.entry);

    if (!module.default || typeof module.default !== 'function') {
      throw new Error(`App ${def.id} entrypoint must export default function`);
    }

    return module.default;
  }
}
