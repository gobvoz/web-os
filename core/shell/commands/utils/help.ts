import type { ShellService } from '../../shell.service';

export interface HelpMeta {
  usage?: string;
  options?: { flag: string; description: string }[];
  examples?: string[];
  exitCodes?: { code: number; description: string }[];
  category?: string;
}

export function createHelpCommand(shell: ShellService) {
  const cmd = {
    name: 'help',
    description: 'Show help about built-in commands',
    help: {
      usage: 'help [command]',
      options: [{ flag: '--all, -a', description: 'Show detailed help for all commands' }],
      examples: ['help', 'help ls', 'ls --help'],
    } as HelpMeta,

    async execute(args: string[]) {
      if (args.length === 0) {
        // list all commands with short descriptions
        const lines = shell
          .listCommands()
          .sort((a, b) => a.name.localeCompare(b.name))
          .map(c => `${c.name}\t- ${c.description}`);
        return { stdout: lines.join('\n'), stderr: '', exitCode: 0 };
      }

      if (args[0] === '--all' || args[0] === '-a') {
        const cmds = shell.listCommands().sort((a, b) => a.name.localeCompare(b.name));
        const parts: string[] = [];
        for (const c of cmds) {
          const h = (c as any).help as HelpMeta | undefined;
          const title = `${h?.name ?? c.name} - ${h?.description ?? c.description}`;
          parts.push(title);
          if (h?.usage) parts.push(`Usage: ${h.usage}`);
          if (h?.options)
            parts.push(
              `Options: ${h.options.map((o: any) => o.flag + ' ' + o.description).join(', ')}`,
            );
          if (h?.examples) parts.push(`Examples: ${h.examples.join(' ; ')}`);
          parts.push('');
        }
        return { stdout: parts.join('\n'), stderr: '', exitCode: 0 };
      }

      const name = args[0];
      const cmd = shell.getCommand(name);
      if (!cmd) {
        return { stdout: '', stderr: `${name}: command not found`, exitCode: 127 };
      }

      const meta = (cmd as any).help as HelpMeta | undefined;
      if (!meta) {
        return { stdout: `${cmd.name} - ${cmd.description}`, stderr: '', exitCode: 0 };
      }

      const title = `${meta?.name ?? cmd.name} - ${meta?.description ?? cmd.description}`;
      let out = `${title}\n`;
      if (meta.usage) out += `\nUsage:\n  ${meta.usage}\n`;
      if (meta.options && meta.options.length) {
        out += `\nOptions:\n`;
        for (const o of meta.options) out += `  ${o.flag}\t${o.description}\n`;
      }
      if (meta.examples && meta.examples.length) {
        out += `\nExamples:\n`;
        for (const ex of meta.examples) out += `  ${ex}\n`;
      }

      return { stdout: out.trimEnd(), stderr: '', exitCode: 0 };
    },
  };

  return cmd;
}

export default createHelpCommand;
