export type CommandHandler = (cmd: string) => void;

export class BootstrapLogger {
  private buffer: string[] = [];
  private maxBuffer = 2000;
  private overlay: HTMLDivElement | null = null;
  private outputEl: HTMLPreElement | null = null;
  private inputEl: HTMLInputElement | null = null;
  private handlers: CommandHandler[] = [];

  constructor() {
    if (typeof document !== 'undefined') this.createOverlay();
  }

  onCommand(fn: CommandHandler) {
    this.handlers.push(fn);
  }

  emitCommand(cmd: string) {
    for (const h of this.handlers) h(cmd);
  }

  log(level: string, ...args: any[]) {
    const ts = new Date().toISOString();
    const line = `[${ts}] ${level.toUpperCase()}: ${args.map(a => this.stringify(a)).join(' ')}\n`;
    this.buffer.push(line);
    if (this.buffer.length > this.maxBuffer) this.buffer.shift();
    this.appendToOverlay(line);
  }

  getBuffer() {
    return this.buffer.slice();
  }

  drainTo(fn: (level: string, ...args: any[]) => void) {
    for (const l of this.buffer) {
      // simple parse: remove timestamp and level
      const m = l.replace(/^\[.*?\]\s*/, '');
      const split = m.indexOf(':');
      const level = split > -1 ? m.slice(0, split).trim().toLowerCase() : 'info';
      const msg = split > -1 ? m.slice(split + 1).trim() : m;
      fn(level, msg);
    }
  }

  private stringify(v: any) {
    try {
      if (typeof v === 'string') return v;
      return JSON.stringify(v);
    } catch {
      return String(v);
    }
  }

  private createOverlay() {
    if (this.overlay) return;
    const style = document.createElement('style');
    style.textContent = `
      #bootstrap-console { position:fixed; left:8px; right:8px; top:8px; bottom:8px; background:rgba(0,0,0,0.85); color:#ddd; z-index:99999; font-family: monospace; font-size:12px; display:flex; flex-direction:column; padding:8px; }
      #bootstrap-console pre { flex:1; overflow:auto; margin:0; white-space:pre-wrap; }
      #bootstrap-console .input { border-top:1px solid rgba(255,255,255,0.06); padding-top:6px; }
      #bootstrap-console input { width:100%; background:transparent; color:#fff; border:0; outline:none; font-family:monospace; font-size:12px }
    `;
    document.head.appendChild(style);

    this.overlay = document.createElement('div');
    this.overlay.id = 'bootstrap-console';

    this.outputEl = document.createElement('pre');
    this.outputEl.id = 'bootstrap-console-output';
    this.overlay.appendChild(this.outputEl);

    const inputWrap = document.createElement('div');
    inputWrap.className = 'input';
    this.inputEl = document.createElement('input');
    this.inputEl.placeholder = 'bootstrap> press Enter to run shell command';
    this.inputEl.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        const v = this.inputEl!.value.trim();
        this.inputEl!.value = '';
        if (v) {
          this.log('cmd', v);
          this.emitCommand(v);
        }
      }
    });
    inputWrap.appendChild(this.inputEl);
    this.overlay.appendChild(inputWrap);

    document.body.appendChild(this.overlay);
  }

  private appendToOverlay(line: string) {
    if (!this.outputEl) return;
    this.outputEl.textContent += line;
    this.outputEl.scrollTop = this.outputEl.scrollHeight;
  }

  hide() {
    if (this.overlay && this.overlay.parentElement)
      this.overlay.parentElement.removeChild(this.overlay);
    this.overlay = null;
    this.outputEl = null;
    this.inputEl = null;
  }
}

export default BootstrapLogger;
