export interface Process {
  pid: number;
  name: string;
  start(): Promise<void> | void;
  stop(): Promise<void> | void;
}
