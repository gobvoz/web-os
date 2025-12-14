import type { IndexedDBVFS } from '@core/vfs/indexeddb-vfs';

export interface ShellCommand {
  name: string;
  description: string;
  execute: (args: string[], options?: ShellCommandOptions) => Promise<ShellResult>;
}

export interface ShellCommandOptions {
  cwd?: string; // Current working directory
  stdin?: string; // Standard input
  env?: Record<string, string>; // Environment variables
}

export interface ShellResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export class ShellService {
  private commands = new Map<string, ShellCommand>();
  private vfs: IndexedDBVFS;
  private cwd: string = '/'; // Current working directory

  constructor(vfs: IndexedDBVFS) {
    this.vfs = vfs;
  }

  /**
   * Register a shell command
   */
  registerCommand(command: ShellCommand): void {
    this.commands.set(command.name, command);
  }

  /**
   * Execute a shell command
   */
  async execute(commandLine: string, options?: ShellCommandOptions): Promise<ShellResult> {
    // Parse command line
    const parts = commandLine.trim().split(/\s+/);
    const commandName = parts[0];
    const args = parts.slice(1);

    // Find command
    const command = this.commands.get(commandName);
    if (!command) {
      return {
        stdout: '',
        stderr: `${commandName}: command not found`,
        exitCode: 127,
      };
    }

    // Execute command
    try {
      const result = await command.execute(args, {
        cwd: options?.cwd || this.cwd,
        stdin: options?.stdin,
        env: options?.env,
      });
      return result;
    } catch (error) {
      return {
        stdout: '',
        stderr: error instanceof Error ? error.message : String(error),
        exitCode: 1,
      };
    }
  }

  /**
   * Get current working directory
   */
  getCwd(): string {
    return this.cwd;
  }

  /**
   * Set current working directory
   */
  setCwd(path: string): void {
    this.cwd = path;
  }

  /**
   * Get VFS instance (for commands to use)
   */
  getVFS(): IndexedDBVFS {
    return this.vfs;
  }

  /**
   * List all registered commands
   */
  listCommands(): ShellCommand[] {
    return Array.from(this.commands.values());
  }

  /**
   * Get command by name
   */
  getCommand(name: string): ShellCommand | undefined {
    return this.commands.get(name);
  }
}
