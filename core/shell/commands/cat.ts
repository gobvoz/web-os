import type { ShellCommand, ShellCommandOptions, ShellResult } from '../shell.service';
import type { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';

export function createCatCommand(vfs: IndexedDBVFS): ShellCommand {
  return {
    name: 'cat',
    description: 'Display file contents',

    async execute(args: string[], options?: ShellCommandOptions): Promise<ShellResult> {
      if (args.length === 0) {
        return {
          stdout: '',
          stderr: 'cat: missing file operand',
          exitCode: 1,
        };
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
