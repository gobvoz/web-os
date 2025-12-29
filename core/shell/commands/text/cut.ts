import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';

function parseFields(spec: string): number[] {
  const parts = spec.split(',');
  const out: number[] = [];
  for (const p of parts) {
    if (p.includes('-')) {
      const [a, b] = p.split('-').map(Number);
      const start = Number.isFinite(a) ? a : 1;
      const end = Number.isFinite(b) ? b : start;
      for (let i = start; i <= end; i++) out.push(i - 1);
    } else {
      const n = Number(p);
      if (Number.isFinite(n)) out.push(n - 1);
    }
  }
  return out.filter((v, i, a) => a.indexOf(v) === i && v >= 0);
}

export function createCutCommand(): ShellCommand {
  return {
    name: 'cut',
    description: 'Cut fields from lines',
    help: {
      usage: 'cut -f <fields> [file]',
      examples: ['cut -f1 file.txt', 'echo a,b | cut -f1 -d,'],
    },
    async execute(args: string[], options?: ShellCommandOptions): Promise<ShellResult> {
      const stdin = options?.stdin ?? '';
      if (!stdin) return { stdout: '', stderr: 'cut: no input', exitCode: 2 };

      // support: cut -f LIST
      const fIndex = args.findIndex(a => a === '-f');
      if (fIndex === -1 || !args[fIndex + 1]) {
        return { stdout: '', stderr: 'cut: only -f LIST supported', exitCode: 2 };
      }
      const spec = args[fIndex + 1];
      const fields = parseFields(spec);
      const lines = stdin.replace(/\r?\n$/, '').split(/\r?\n/);
      const out = lines.map(line => {
        const parts = line.split('\t');
        // fallback to whitespace if only one part
        const cols = parts.length > 1 ? parts : line.split(/\s+/);
        const picked = fields.map(i => (i < cols.length ? cols[i] : '')).filter(Boolean);
        return picked.join('\t');
      });
      return { stdout: out.join('\n'), stderr: '', exitCode: 0 };
    },
  };
}

export default createCutCommand;
