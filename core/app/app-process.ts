import { AppDefinition } from './app-definition';

export class AppProcess {
  constructor(
    public readonly pid: number,
    public readonly def: AppDefinition,
    private readonly entry: (api: any) => void,
  ) {}

  start(api: any) {
    this.entry(api);
  }
}
