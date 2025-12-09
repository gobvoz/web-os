import { AppDefinition } from './app-definition';

export class AppProcess {
  constructor(
    public readonly pid: number,
    public readonly def: AppDefinition,
    private readonly entry: (api: any, payload?: any) => void,
  ) {}

  start(api: any, payload?: any) {
    this.entry(api, payload);
  }
}
