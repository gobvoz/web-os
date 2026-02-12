import type { ShellCommand, ShellCommandOptions, ShellResult } from '../../shell.service';
import type { Kernel } from '@core/kernel/kernel';
import type { VFSDriver } from '@core/vfs/vfs-driver.interface';
import type { AppDefinition } from '@core/app/app-definition';
import type { InstallerService } from '@core/app/installer.service';
import type { AppRegistry } from '@core/app/app-registry';
import type { AppRuntimeService } from '@core/app/app-runtime.service';

/**
 * `app` command - manage and run user applications.
 *
 * Subcommands:
 *   app install <path> - install app from VFS folder
 *   app run     <path> - run app directly without installing
 *   app create  <name> - scaffold new app template
 *   app list           - list installed apps
 *   app info    <id>   - show app details
 */
export function createAppCommand(kernel: Kernel, vfs: VFSDriver): ShellCommand {
  return {
    name: 'app',
    description: 'Manage and run user applications',
    help: {
      usage: 'app <subcommand> [args]',
      options: [
        {
          flag: 'install <path>',
          description: 'Install app from a VFS folder containing manifest.json',
        },
        {
          flag: 'run <path>',
          description: 'Run app directly from a VFS folder (dev mode, no install)',
        },
        { flag: 'create <name>', description: 'Create a new app template in current directory' },
        { flag: 'list', description: 'List all installed applications' },
        { flag: 'info <id>', description: 'Show detailed info about an installed app' },
      ],
      examples: [
        'app install /tmp/my-app',
        'app run /tmp/my-app',
        'app create my-app',
        'app list',
        'app info calculator',
      ],
      category: 'system',
    },

    async execute(args: string[], options?: ShellCommandOptions): Promise<ShellResult> {
      if (args.length === 0) {
        return {
          stdout: '',
          stderr: 'Usage: app <install|run|create|list|info> [args]\nRun "app --help" for details.',
          exitCode: 1,
        };
      }

      const sub = args[0];
      const rest = args.slice(1);
      const cwd = options?.cwd || '/';

      switch (sub) {
        case 'install':
          return handleInstall(rest, cwd);
        case 'run':
          return handleRun(rest, cwd);
        case 'create':
          return handleCreate(rest, cwd);
        case 'list':
          return handleList();
        case 'info':
          return handleInfo(rest);
        default:
          return {
            stdout: '',
            stderr: `Unknown subcommand: ${sub}\nAvailable: install, run, create, list, info`,
            exitCode: 1,
          };
      }
    },
  };

  // ---------------------------------------------------------------
  // app install <path>
  // ---------------------------------------------------------------
  async function handleInstall(args: string[], cwd: string): Promise<ShellResult> {
    if (args.length === 0) {
      return { stdout: '', stderr: 'Usage: app install <path-to-app-folder>', exitCode: 1 };
    }

    const rawPath = args[0];
    const appPath = resolvePath(cwd, rawPath);

    // 1. Read manifest
    let manifest: AppDefinition;
    try {
      manifest = await readManifest(appPath);
    } catch (err) {
      return { stdout: '', stderr: `Error: ${err}`, exitCode: 1 };
    }

    // 2. Verify entry file exists
    const entryFile = manifest.entry || 'main.js';
    const entryPath = `${appPath}/${entryFile}`;
    const entryContent = await vfs.readFile(entryPath);
    if (!entryContent) {
      return { stdout: '', stderr: `Error: Entry file not found at ${entryPath}`, exitCode: 1 };
    }

    // 3. Copy files to /apps/<id>/
    const targetFolder = `/apps/${manifest.id}`;
    try {
      await vfs.copy(appPath, targetFolder);
    } catch (err) {
      return { stdout: '', stderr: `Error copying app files: ${err}`, exitCode: 1 };
    }

    // 4. Register via InstallerService
    try {
      const installer = await kernel.getService<InstallerService>('installer');
      const { installId } = await installer.installFromManifest(manifest, { source: 'vfs' });

      // Auto-approve user-installed apps (no pending workflow for local installs)
      try {
        await installer.approveInstall(installId);
      } catch {
        // may already be approved
      }
    } catch (err) {
      return { stdout: '', stderr: `Error registering app: ${err}`, exitCode: 1 };
    }

    const lines = [
      `App "${manifest.name}" (${manifest.id}) installed successfully`,
      `  Location: ${targetFolder}`,
      `  Entry:    ${manifest.entry || 'main.js'}`,
      '',
      `Run it with: app run ${appPath}`,
      `Or launch from App Manager / Desktop`,
    ];
    return { stdout: lines.join('\n'), stderr: '', exitCode: 0 };
  }

  // ---------------------------------------------------------------
  // app run <path>
  // ---------------------------------------------------------------
  async function handleRun(args: string[], cwd: string): Promise<ShellResult> {
    if (args.length === 0) {
      return { stdout: '', stderr: 'Usage: app run <path-to-app-folder>', exitCode: 1 };
    }

    const rawPath = args[0];
    const appPath = resolvePath(cwd, rawPath);

    // 1. Read manifest
    let manifest: AppDefinition;
    try {
      manifest = await readManifest(appPath);
    } catch (err) {
      return { stdout: '', stderr: `Error: ${err}`, exitCode: 1 };
    }

    // 2. Verify entry file exists
    const entryFile = manifest.entry || 'main.js';
    const entryPath = `${appPath}/${entryFile}`;
    const entryContent = await vfs.readFile(entryPath);
    if (!entryContent) {
      return { stdout: '', stderr: `Error: Entry file not found at ${entryPath}`, exitCode: 1 };
    }

    // 3. Run directly from the given path via AppRuntimeService (no install)
    try {
      const runtime = await kernel.getService<AppRuntimeService>('appRuntime');
      const pid = await runtime.startAppFromPath(appPath, manifest);

      if (pid === null) {
        return { stdout: '', stderr: 'App launch was cancelled (permission denied)', exitCode: 1 };
      }

      return { stdout: `  App "${manifest.name}" running (PID: ${pid})`, stderr: '', exitCode: 0 };
    } catch (err) {
      return { stdout: '', stderr: `Error running app: ${err}`, exitCode: 1 };
    }
  }

  // ---------------------------------------------------------------
  // app create <name>
  // ---------------------------------------------------------------
  async function handleCreate(args: string[], cwd: string): Promise<ShellResult> {
    if (args.length === 0) {
      return { stdout: '', stderr: 'Usage: app create <app-name>', exitCode: 1 };
    }

    const appName = args[0].toLowerCase().replace(/[^a-z0-9-]/g, '-');
    const appPath = resolvePath(cwd, appName);

    // Check if folder already exists
    try {
      const existing = await vfs.readdir(appPath);
      if (existing && existing.length > 0) {
        return { stdout: '', stderr: `Error: Folder ${appPath} already exists`, exitCode: 1 };
      }
    } catch {
      // folder doesn't exist — that's fine
    }

    // Create folder
    await vfs.mkdir(appPath);

    // Create manifest.json
    const manifest = {
      id: appName,
      name: appName
        .split('-')
        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' '),
      version: '1.0.0',
      description: `My custom ${appName} application`,
      entry: 'main.js',
      icon: 'icon.svg',
      styles: ['styles.css'],
    };
    await vfs.writeFile(`${appPath}/manifest.json`, JSON.stringify(manifest, null, 2));

    // Create main.js
    const mainJs = `// ${manifest.name} — custom WebOS application
// Documentation: help app-sdk

export default function(api) {
  const container = document.createElement('div');
  container.innerHTML = \`
    <div style="padding: 20px; font-family: sans-serif;">
      <h1>Hello from ${manifest.name}!</h1>
      <p>Edit <code>${appPath}/main.js</code> to customize this app.</p>
      <p>Available API:</p>
      <ul>
        <li><strong>api.ipc</strong> — send/receive messages</li>
        <li><strong>api.vfs</strong> — read/write files</li>
        <li><strong>api.ui</strong> — open windows</li>
        <li><strong>api.shell</strong> — execute commands</li>
      </ul>
      <button id="btn-click">Click me!</button>
      <p id="counter">Clicks: 0</p>
    </div>
  \`;

  api.ui.openWindow({
    title: '${manifest.name}',
    content: container,
    width: 450,
    height: 350,
  });

  let clicks = 0;
  container.querySelector('#btn-click').addEventListener('click', () => {
    clicks++;
    container.querySelector('#counter').textContent = 'Clicks: ' + clicks;
  });

  api.onDestroy(() => {
    // Cleanup when window is closed
  });
}
`;
    await vfs.writeFile(`${appPath}/main.js`, mainJs);

    // Create styles.css
    const stylesCss = `/* ${manifest.name} styles */
`;
    await vfs.writeFile(`${appPath}/styles.css`, stylesCss);

    // Create icon.svg (simple colored square)
    const hue = Math.floor(Math.random() * 360);
    const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="12" fill="hsl(${hue}, 70%, 50%)"/>
  <text x="32" y="42" text-anchor="middle" fill="white" font-size="28" font-family="sans-serif">${appName.charAt(0).toUpperCase()}</text>
</svg>`;
    await vfs.writeFile(`${appPath}/icon.svg`, iconSvg);

    const lines = [
      `App "${manifest.name}" created at ${appPath}`,
      '',
      'Files:',
      `  ${appPath}/manifest.json`,
      `  ${appPath}/main.js`,
      `  ${appPath}/styles.css`,
      `  ${appPath}/icon.svg`,
      '',
      'Next steps:',
      `  1. Edit main.js with text-editor`,
      `  2. Run:     app run ${appPath}`,
      `  3. Install: app install ${appPath}`,
    ];
    return { stdout: lines.join('\n'), stderr: '', exitCode: 0 };
  }

  // ---------------------------------------------------------------
  // app list
  // ---------------------------------------------------------------
  async function handleList(): Promise<ShellResult> {
    try {
      const registry = await kernel.getService<AppRegistry>('appRegistry');
      const apps = registry.getInstalledApps();

      if (!apps || apps.length === 0) {
        return { stdout: 'No installed applications', stderr: '', exitCode: 0 };
      }

      const lines = [
        'ID               NAME                 VERSION  SYSTEM',
        '───              ────                 ───────  ──────',
      ];
      apps.forEach((app: any) => {
        const id = String(app.id).padEnd(16);
        const name = String(app.name).padEnd(20);
        const version = String(app.version || '-').padEnd(8);
        const sys = app.system ? 'yes' : '';
        lines.push(`${id} ${name} ${version} ${sys}`);
      });
      return { stdout: lines.join('\n'), stderr: '', exitCode: 0 };
    } catch (err) {
      return { stdout: '', stderr: String(err), exitCode: 1 };
    }
  }

  // ---------------------------------------------------------------
  // app info <id>
  // ---------------------------------------------------------------
  async function handleInfo(args: string[]): Promise<ShellResult> {
    if (args.length === 0) {
      return { stdout: '', stderr: 'Usage: app info <app-id>', exitCode: 1 };
    }

    try {
      const registry = await kernel.getService<AppRegistry>('appRegistry');
      const app = registry.getManifest(args[0]);

      if (!app) {
        return { stdout: '', stderr: `App "${args[0]}" not found`, exitCode: 1 };
      }

      const lines = [
        `ID:          ${app.id}`,
        `Name:        ${app.name}`,
        `Version:     ${app.version || '-'}`,
        `Description: ${app.description || '-'}`,
        `Entry:       ${app.entry}`,
        `Icon:        ${app.icon || '-'}`,
        `System:      ${app.system ? 'yes' : 'no'}`,
      ];

      if (app.permissions) {
        lines.push('Permissions:');
        if (app.permissions.vfs?.read)
          lines.push(`  VFS Read:  ${app.permissions.vfs.read.join(', ')}`);
        if (app.permissions.vfs?.write)
          lines.push(`  VFS Write: ${app.permissions.vfs.write.join(', ')}`);
        if (app.permissions.system) {
          Object.entries(app.permissions.system).forEach(([k, v]) => {
            if (v) lines.push(`  System:    ${k}`);
          });
        }
      }

      return { stdout: lines.join('\n'), stderr: '', exitCode: 0 };
    } catch (err) {
      return { stdout: '', stderr: String(err), exitCode: 1 };
    }
  }

  // ---------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------
  function resolvePath(cwd: string, target: string): string {
    if (target.startsWith('/')) return target.replace(/\/+$/, '');
    const base = cwd.replace(/\/+$/, '');
    const resolved = `${base}/${target}`.replace(/\/+/g, '/').replace(/\/+$/, '');
    return resolved;
  }

  async function readManifest(appPath: string): Promise<AppDefinition> {
    const manifestPath = `${appPath}/manifest.json`;
    const raw = await vfs.readFile(manifestPath);
    if (!raw) {
      throw new Error(`manifest.json not found at ${manifestPath}`);
    }

    const text = typeof raw === 'string' ? raw : new TextDecoder().decode(raw);
    let manifest: AppDefinition;
    try {
      manifest = JSON.parse(text);
    } catch {
      throw new Error(`Invalid JSON in ${manifestPath}`);
    }

    if (!manifest.id) throw new Error('manifest.json: missing required field "id"');
    if (!manifest.name) throw new Error('manifest.json: missing required field "name"');
    if (!manifest.entry) throw new Error('manifest.json: missing required field "entry"');

    return manifest;
  }
}

export default createAppCommand;
