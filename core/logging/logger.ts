import BootstrapLogger from './bootstrap-logger';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'cmd';

export class Logger {
  private buffer: { ts: string; level: LogLevel; msg: string }[] = [];
  private maxBuffer = 5000;
  private bootstrap?: BootstrapLogger;
  private commandHandler?: (line: string) => Promise<void> | void;
  private originalConsole = {
    log: console.log,
    warn: console.warn,
    error: console.error,
    debug: (console as any).debug,
  };

  constructor(bootstrap?: BootstrapLogger) {
    this.bootstrap = bootstrap;
  }

  private push(level: LogLevel, msg: string) {
    const ts = new Date().toISOString();
    this.buffer.push({ ts, level, msg });
    if (this.buffer.length > this.maxBuffer) this.buffer.shift();

    // Write to bootstrap overlay if present
    if (this.bootstrap) this.bootstrap.log(level, msg);

    // Always mirror to original console for developer visibility
    if (level === 'error') this.originalConsole.error(`[${ts}] ${msg}`);
    else if (level === 'warn') this.originalConsole.warn(`[${ts}] ${msg}`);
    else this.originalConsole.log(`[${ts}] ${msg}`);
  }

  debug(...args: any[]) {
    this.push('debug', args.map(a => this.stringify(a)).join(' '));
  }

  info(...args: any[]) {
    this.push('info', args.map(a => this.stringify(a)).join(' '));
  }

  warn(...args: any[]) {
    this.push('warn', args.map(a => this.stringify(a)).join(' '));
  }

  error(...args: any[]) {
    this.push('error', args.map(a => this.stringify(a)).join(' '));
  }

  cmd(line: string) {
    this.push('cmd', line);
    if (this.commandHandler) {
      try {
        // fire and forget
        const res = this.commandHandler(line);
        if (res && typeof (res as any).then === 'function')
          (res as any).catch((e: any) => this.error(e));
      } catch (e) {
        this.error(e);
      }
    }
  }

  setCommandHandler(fn: (line: string) => Promise<void> | void) {
    this.commandHandler = fn;
  }

  getLogs() {
    return this.buffer.slice();
  }

  private stringify(v: any) {
    try {
      if (typeof v === 'string') return v;
      return JSON.stringify(v);
    } catch {
      return String(v);
    }
  }
}

export default Logger;
