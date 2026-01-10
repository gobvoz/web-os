import type { VFSDriver } from '@core/vfs/vfs-driver.interface';
import type { Kernel } from '@core/kernel/kernel';
import type { AppRegistry } from '@core/app/app-registry';
import type { AppRuntimeService } from '@core/app/app-runtime.service';

export interface HelpMeta {
  usage?: string;
  options?: { flag: string; description: string }[];
  examples?: string[];
  exitCodes?: { code: number; description: string }[];
  category?: string;
}

export interface ShellCommand {
  name: string;
  description: string;
  execute: (args: string[], options?: ShellCommandOptions) => Promise<ShellResult>;
  // Optional rich help metadata for automatic help generation
  help?: HelpMeta;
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
  private vfs: VFSDriver;
  private kernel?: Kernel;
  private cwd: string = '/'; // Current working directory

  constructor(vfs: VFSDriver, kernel?: Kernel) {
    this.vfs = vfs;
    this.kernel = kernel;
  }

  /**
   * Register a shell command
   */
  registerCommand(command: ShellCommand): void {
    // Do not synthesize help metadata here. Commands must provide explicit help.
    this.commands.set(command.name, command);
  }

  /**
   * Execute a shell command
   */
  async execute(commandLine: string, options?: ShellCommandOptions): Promise<ShellResult> {
    // Support simple pipelines and redirections:
    // pipeline: cmd1 | cmd2 | cmd3
    // redir: cmd > file, cmd >> file, cmd < file
    const cwd = options?.cwd || this.cwd;

    function makeAbsPath(base: string, target: string): string {
      if (!target) return base;
      if (target.startsWith('/')) return target;
      return `${base.replace(/\/$/, '')}/${target}`.replace(/\/+/g, '/');
    }

    function parseSegment(seg: string) {
      const parts = seg.trim().split(/\s+/);
      const args: string[] = [];
      let inputFile: string | null = null;
      let outputFile: string | null = null;
      let append = false;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (p === '<') {
          inputFile = parts[++i] ?? null;
        } else if (p === '>' || p === '>>') {
          append = p === '>>' || append;
          outputFile = parts[++i] ?? null;
        } else {
          args.push(p);
        }
      }
      return { args, inputFile, outputFile, append };
    }

    const segments = commandLine
      .split('|')
      .map(s => s.trim())
      .filter(Boolean);
    let currentStdin = options?.stdin ?? '';
    let lastResult: ShellResult = { stdout: '', stderr: '', exitCode: 0 };

    try {
      for (let si = 0; si < segments.length; si++) {
        const seg = segments[si];
        const { args, inputFile, outputFile, append } = parseSegment(seg);
        if (args.length === 0) {
          lastResult = { stdout: '', stderr: 'empty command', exitCode: 2 };
          break;
        }

        const cmdName = args[0];
        const cmdArgs = args.slice(1);
        const cmd = this.commands.get(cmdName);
        if (!cmd) {
          // Command not found in built-ins — try to resolve as an installed application
          let handledByApp = false;
          try {
            if (this.kernel) {
              const registry = await this.kernel.getService<AppRegistry>('appRegistry');
              const runtime = await this.kernel.getService<AppRuntimeService>('appRuntime');
              const app = registry?.getAppById(cmdName as string);
              if (app) {
                const pid = await runtime.startApp(app, { args: cmdArgs });
                if (pid) {
                  lastResult = {
                    stdout: `Launched ${app.name} (pid ${pid})`,
                    stderr: '',
                    exitCode: 0,
                  };
                } else {
                  lastResult = { stdout: '', stderr: `Failed to launch ${cmdName}`, exitCode: 1 };
                }
                handledByApp = true;
              }
            }
          } catch (err) {
            // ignore and fall through to command-not-found
          }

          if (handledByApp) {
            currentStdin = '';
            continue;
          }

          lastResult = { stdout: '', stderr: `${cmdName}: command not found`, exitCode: 127 };
          break;
        }

        // If caller asked for help for this command, render help and skip execution.
        if (cmdArgs.includes('--help') || cmdArgs.includes('-h')) {
          const meta = cmd.help;
          if (!meta) {
            lastResult = { stdout: '', stderr: `${cmdName}: no help available`, exitCode: 2 };
            break;
          }

          // Use command's top-level name/description for the title; help meta contains only
          // usage/options/examples to avoid duplication.
          let out = `${cmd.name} - ${cmd.description}\n`;
          if (meta.usage) out += `\nUsage:\n  ${meta.usage}\n`;
          if (meta.options && meta.options.length) {
            out += `\nOptions:\n`;
            for (const o of meta.options) {
              out += `  ${o.flag}\t${o.description}\n`;
            }
          }
          if (meta.examples && meta.examples.length) {
            out += `\nExamples:\n`;
            for (const ex of meta.examples) out += `  ${ex}\n`;
          }

          lastResult = { stdout: out.trimEnd(), stderr: '', exitCode: 0 };
          currentStdin = '';
        }

        // input redirection overrides stdin
        if (inputFile) {
          const abs = makeAbsPath(cwd, inputFile);
          const data = await this.vfs.readFile(abs);
          currentStdin = data ?? '';
        }

        // If we already set lastResult due to --help, skip executing the command.
        let res: ShellResult;
        if (
          lastResult &&
          lastResult.exitCode === 0 &&
          lastResult.stdout &&
          (cmdArgs.includes('--help') || cmdArgs.includes('-h'))
        ) {
          res = lastResult;
        } else {
          res = await cmd.execute(cmdArgs, { cwd, stdin: currentStdin });
        }

        // If this command failed, stop pipeline
        if (res.exitCode !== 0) {
          lastResult = res;
          break;
        }

        // If output redirection is present on this segment, write file and suppress stdout
        if (outputFile) {
          const absOut = makeAbsPath(cwd, outputFile!);
          if (append) {
            const existing = (await this.vfs.readFile(absOut)) ?? '';
            await this.vfs.writeFile(absOut, existing + res.stdout + (res.stdout ? '\n' : ''));
          } else {
            await this.vfs.writeFile(absOut, res.stdout + (res.stdout ? '\n' : ''));
          }
          lastResult = { stdout: '', stderr: res.stderr, exitCode: res.exitCode };
          // After redirection to file, pipeline typically doesn't pass stdout along
          currentStdin = '';
        } else {
          // pass stdout to next command stdin
          currentStdin = res.stdout;
          lastResult = res;
        }
      }

      return lastResult;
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
  getVFS(): VFSDriver {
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
