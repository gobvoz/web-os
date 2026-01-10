import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';
import type { VFSDriver } from '@core/vfs/vfs-driver.interface';

export function createCatCommand(vfs: VFSDriver): ShellCommand {
  return {
    name: 'cat',
    description: 'Display file contents',
    help: {
      usage: 'cat [file]',
      examples: ['cat file.txt', 'echo hello | cat'],
    },

    async execute(args: string[], options?: ShellCommandOptions): Promise<ShellResult> {
      if (args.length === 0) {
        // If no args provided, read from stdin (supports piping / input redirection)
        const stdin = options?.stdin ?? '';
        const out = typeof stdin === 'string' ? stdin.replace(/\r?\n$/, '') : '';
        return { stdout: out, stderr: '', exitCode: 0 };
      }

      try {
        const path = args[0];

        // Resolve path
        const targetPath = path.startsWith('/') ? path : `${options?.cwd}/${path}`;

        // Read file
        const content = await vfs.readFile(targetPath);

        // Convert Uint8Array to string if needed
        let textContent: string;
        if (content instanceof Uint8Array) {
          const decoder = new TextDecoder('utf-8');
          textContent = decoder.decode(content);
        } else if (typeof content === 'string') {
          textContent = content;
        } else {
          textContent = '';
        }

        return {
          stdout: textContent,
          stderr: '',
          exitCode: 0,
        };
      } catch (error) {
        return {
          stdout: '',
          stderr: `cat: ${error instanceof Error ? error.message : String(error)}`,
          exitCode: 1,
        };
      }
    },
  };
}
