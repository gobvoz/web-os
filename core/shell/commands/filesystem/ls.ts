import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';
import type { VFSDriver } from '@core/vfs/vfs-driver.interface';

export function createLsCommand(vfs: VFSDriver): ShellCommand {
  return {
    name: 'ls',
    description: 'List directory contents',
    help: {
      usage: 'ls [path]',
      options: [{ flag: '-a', description: 'Include hidden files' }],
      examples: ['ls', 'ls /usr/bin'],
    },

    async execute(args: string[], options?: ShellCommandOptions): Promise<ShellResult> {
      try {
        const path = args[0] || options?.cwd || '/';

        // Resolve path
        const targetPath = path.startsWith('/') ? path : `${options?.cwd}/${path}`;

        // Read directory
        const items = await vfs.readdir(targetPath);

        // Get stats for each item
        const stats = await Promise.all(
          items.map(async (name: string) => {
            const itemPath = targetPath === '/' ? `/${name}` : `${targetPath}/${name}`;
            const stat = await vfs.stat(itemPath);
            return stat;
          }),
        );

        // Format output
        const validStats = stats.filter((stat): stat is NonNullable<typeof stat> => stat !== null);
        const output = validStats
          .map(stat => {
            const type = stat.type === 'dir' ? 'd' : '-';
            const size = 0; // VFSRecord doesn't have size yet
            const name = stat.name;
            return `${type} ${size.toString().padStart(10)} ${name}`;
          })
          .join('\n');

        return {
          stdout: output,
          stderr: '',
          exitCode: 0,
        };
      } catch (error) {
        return {
          stdout: '',
          stderr: `ls: ${error instanceof Error ? error.message : String(error)}`,
          exitCode: 1,
        };
      }
    },
  };
}
