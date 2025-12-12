export interface Process {
  pid: number;
  name: string;
  appId?: string;
  status?: string;
  start(): Promise<void> | void;
  stop(): Promise<void> | void;
}
