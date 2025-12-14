interface TerminalState {
  currentDir: string;
  history: string[];
  historyIndex: number;
  output: Array<{ type: 'input' | 'output' | 'error'; text: string }>;
}

export default function (api: any) {
  const state: TerminalState = {
    currentDir: '/home/root',
    history: [],
    historyIndex: -1,
    output: [],
  };

  const container = document.createElement('div');
  container.className = 'terminal-container';
  container.innerHTML = `
    <div class="terminal-output" id="terminal-output"></div>
    <div class="terminal-input-line">
      <span class="terminal-prompt" id="terminal-prompt"></span>
      <input type="text" class="terminal-input" id="terminal-input" autocomplete="off" spellcheck="false" />
    </div>
  `;

  const outputEl = container.querySelector('#terminal-output') as HTMLDivElement;
  const promptEl = container.querySelector('#terminal-prompt') as HTMLSpanElement;
  const inputEl = container.querySelector('#terminal-input') as HTMLInputElement;

  // Styles
  const style = document.createElement('style');
  style.textContent = `
    .terminal-container {
      display: flex;
      flex-direction: column;
      flex: 1;
      background: #1e1e1e;
      color: #d4d4d4;
      font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
      font-size: 14px;
      padding: 10px;
      overflow: hidden;
    }

    .terminal-output {
      flex: 1;
      overflow-y: auto;
      overflow-x: hidden;
      margin-bottom: 10px;
      word-wrap: break-word;
      white-space: pre-wrap;
    }

    .terminal-output-line {
      margin: 2px 0;
      line-height: 1.4;
    }

    .terminal-output-input {
      color: #d4d4d4;
    }

    .terminal-output-output {
      color: #d4d4d4;
    }

    .terminal-output-error {
      color: #f48771;
    }

    .terminal-output-success {
      color: #73c991;
    }

    .terminal-output-dir {
      color: #569cd6;
    }

    .terminal-output-file {
      color: #d4d4d4;
    }

    .terminal-input-line {
      display: flex;
      align-items: center;
      flex-shrink: 0;
    }

    .terminal-prompt {
      color: #4ec9b0;
      margin-right: 8px;
      white-space: nowrap;
    }

    .terminal-input {
      flex: 1;
      background: transparent;
      border: none;
      outline: none;
      color: #d4d4d4;
      font-family: inherit;
      font-size: inherit;
      caret-color: #d4d4d4;
    }

    .terminal-input::selection {
      background: #264f78;
    }
  `;
  document.head.appendChild(style);

  // Update prompt
  function updatePrompt() {
    promptEl.textContent = `root@webos:${state.currentDir}$`;
  }

  // Add line to output
  function addOutput(
    text: string,
    type: 'input' | 'output' | 'error' | 'success' | 'dir' | 'file' = 'output',
  ) {
    const line = document.createElement('div');
    line.className = `terminal-output-line terminal-output-${type}`;
    line.textContent = text;
    outputEl.appendChild(line);
    outputEl.scrollTop = outputEl.scrollHeight;
  }

  // Execute command
  async function executeCommand(input: string) {
    const trimmedInput = input.trim();
    if (!trimmedInput) return;

    // Add to history
    state.history.push(trimmedInput);
    state.historyIndex = state.history.length;

    // Show input in output
    addOutput(`${promptEl.textContent} ${trimmedInput}`, 'input');

    // Parse command
    const parts = trimmedInput.split(/\s+/);
    const command = parts[0];
    const args = parts.slice(1);

    try {
      await handleCommand(command, args);
    } catch (error) {
      addOutput(`Error: ${error instanceof Error ? error.message : String(error)}`, 'error');
    }
  }

  // Handle command
  async function handleCommand(command: string, args: string[]) {
    switch (command) {
      case 'help':
        showHelp();
        break;

      case 'clear':
        outputEl.innerHTML = '';
        break;

      case 'pwd':
        addOutput(state.currentDir);
        break;

      case 'cd':
        await handleCd(args);
        break;

      case 'ls':
        await handleLs(args);
        break;

      case 'cat':
        await handleCat(args);
        break;

      case 'mkdir':
        await handleMkdir(args);
        break;

      case 'touch':
        await handleTouch(args);
        break;

      case 'rm':
        await handleRm(args);
        break;

      case 'mv':
        await handleMv(args);
        break;

      case 'cp':
        await handleCp(args);
        break;

      case 'echo':
        addOutput(args.join(' '));
        break;

      case 'history':
        state.history.forEach((cmd, i) => addOutput(`${i + 1}  ${cmd}`));
        break;

      case 'ps':
        await handlePs();
        break;

      case 'kill':
        await handleKill(args);
        break;

      case 'apps':
        await handleApps();
        break;

      default:
        // Try to launch as application
        await handleAppLaunch(command, args);
    }
  }

  // Command handlers
  function showHelp() {
    const help = `
Available commands:

File System:
  ls [path]           List files and directories
  cd <path>           Change directory
  pwd                 Print working directory
  cat <file>          Display file contents
  mkdir <path>        Create directory
  touch <file>        Create empty file
  rm <path>           Remove file or directory
  mv <src> <dest>     Move/rename file or directory
  cp <src> <dest>     Copy file or directory

Process & Apps:
  ps                  List running processes
  kill <pid>          Terminate process
  apps                List installed applications
  <app-id> [args]     Launch application

Utilities:
  echo <text>         Print text
  clear               Clear screen
  help                Show this help
  history             Show command history

Navigation:
  ↑/↓                 Navigate command history
  Tab                 Autocomplete (coming soon)
    `.trim();
    addOutput(help);
  }

  async function handleCd(args: string[]) {
    if (args.length === 0) {
      state.currentDir = '/home/root';
      updatePrompt();
      return;
    }

    const targetPath = resolvePath(args[0]);

    // Special case: root directory always exists
    if (targetPath === '/') {
      state.currentDir = '/';
      updatePrompt();
      return;
    }

    // Request file stat via IPC
    return new Promise<void>(resolve => {
      const responseChannel = `vfs:stat-response:${Date.now()}`;

      api.ipc.on(responseChannel, (result: any) => {
        if (result.error) {
          addOutput(`cd: ${result.error}`, 'error');
        } else if (result.type !== 'dir') {
          addOutput(`cd: not a directory: ${targetPath}`, 'error');
        } else {
          state.currentDir = targetPath;
          updatePrompt();
        }
        resolve();
      });

      api.ipc.send('vfs:stat', { path: targetPath, responseChannel });
    });
  }

  async function handleLs(args: string[]) {
    const targetPath = args.length > 0 ? resolvePath(args[0]) : state.currentDir;

    return new Promise<void>(resolve => {
      const responseChannel = `vfs:readdir-response:${Date.now()}`;

      api.ipc.on(responseChannel, (result: any) => {
        if (result.error) {
          addOutput(`ls: ${result.error}`, 'error');
        } else {
          const entries = result.entries as Array<{ name: string; isDirectory: boolean }>;
          if (entries.length === 0) {
            // Empty directory - no output
          } else {
            entries.forEach(entry => {
              // Add / suffix for directories
              const displayName = entry.isDirectory ? entry.name + '/' : entry.name;
              addOutput(displayName, entry.isDirectory ? 'dir' : 'file');
            });
          }
        }
        resolve();
      });

      api.ipc.send('vfs:readdir', { path: targetPath, responseChannel });
    });
  }

  async function handleCat(args: string[]) {
    if (args.length === 0) {
      addOutput('cat: missing file operand', 'error');
      return;
    }

    const filePath = resolvePath(args[0]);

    return new Promise<void>(resolve => {
      const responseChannel = `vfs:readfile-response:${Date.now()}`;

      api.ipc.on(responseChannel, (result: any) => {
        if (result.error) {
          addOutput(`cat: ${result.error}`, 'error');
        } else {
          let content = result.content;
          // Decode Uint8Array to string if needed
          if (content instanceof Uint8Array) {
            const decoder = new TextDecoder('utf-8');
            content = decoder.decode(content);
          }
          addOutput(content);
        }
        resolve();
      });

      api.ipc.send('vfs:readfile', { path: filePath, responseChannel });
    });
  }

  async function handleMkdir(args: string[]) {
    if (args.length === 0) {
      addOutput('mkdir: missing operand', 'error');
      return;
    }

    const dirPath = resolvePath(args[0]);

    return new Promise<void>(resolve => {
      const responseChannel = `vfs:mkdir-response:${Date.now()}`;

      api.ipc.on(responseChannel, (result: any) => {
        if (result.error) {
          addOutput(`mkdir: ${result.error}`, 'error');
        } else {
          addOutput(`Created directory: ${dirPath}`, 'success');
        }
        resolve();
      });

      api.ipc.send('vfs:mkdir', { path: dirPath, responseChannel });
    });
  }

  async function handleTouch(args: string[]) {
    if (args.length === 0) {
      addOutput('touch: missing file operand', 'error');
      return;
    }

    const filePath = resolvePath(args[0]);

    return new Promise<void>(resolve => {
      const responseChannel = `vfs:writefile-response:${Date.now()}`;

      api.ipc.on(responseChannel, (result: any) => {
        if (result.error) {
          addOutput(`touch: ${result.error}`, 'error');
        } else {
          addOutput(`Created file: ${filePath}`, 'success');
        }
        resolve();
      });

      api.ipc.send('vfs:writefile', { path: filePath, content: '', responseChannel });
    });
  }

  async function handleRm(args: string[]) {
    if (args.length === 0) {
      addOutput('rm: missing operand', 'error');
      return;
    }

    const targetPath = resolvePath(args[0]);

    return new Promise<void>(resolve => {
      const responseChannel = `vfs:remove-response:${Date.now()}`;

      api.ipc.on(responseChannel, (result: any) => {
        if (result.error) {
          addOutput(`rm: ${result.error}`, 'error');
        } else {
          addOutput(`Removed: ${targetPath}`, 'success');
        }
        resolve();
      });

      api.ipc.send('vfs:remove', { path: targetPath, responseChannel });
    });
  }

  async function handleMv(args: string[]) {
    if (args.length < 2) {
      addOutput('mv: missing operands', 'error');
      return;
    }

    const sourcePath = resolvePath(args[0]);
    const destPath = resolvePath(args[1]);

    return new Promise<void>(resolve => {
      const responseChannel = `vfs:rename-response:${Date.now()}`;

      api.ipc.on(responseChannel, (result: any) => {
        if (result.error) {
          addOutput(`mv: ${result.error}`, 'error');
        } else {
          addOutput(`Moved: ${sourcePath} → ${destPath}`, 'success');
        }
        resolve();
      });

      api.ipc.send('vfs:rename', { oldPath: sourcePath, newPath: destPath, responseChannel });
    });
  }

  async function handleCp(args: string[]) {
    if (args.length < 2) {
      addOutput('cp: missing operands', 'error');
      return;
    }

    const sourcePath = resolvePath(args[0]);
    const destPath = resolvePath(args[1]);

    return new Promise<void>(resolve => {
      const responseChannel = `vfs:copy-response:${Date.now()}`;

      api.ipc.on(responseChannel, (result: any) => {
        if (result.error) {
          addOutput(`cp: ${result.error}`, 'error');
        } else {
          addOutput(`Copied: ${sourcePath} → ${destPath}`, 'success');
        }
        resolve();
      });

      api.ipc.send('vfs:copy', { sourcePath, destPath, responseChannel });
    });
  }

  async function handlePs() {
    return new Promise<void>(resolve => {
      let handled = false;
      const handler = (processes: any[]) => {
        if (handled) return;
        handled = true;

        if (processes.length === 0) {
          addOutput('No running processes');
        } else {
          addOutput('PID    APP ID           STATUS');
          addOutput('---    ------           ------');
          processes.forEach(proc => {
            const pid = String(proc.pid).padEnd(7);
            const appId = String(proc.appId).padEnd(16);
            const status = proc.status;
            addOutput(`${pid}${appId}${status}`);
          });
        }
        resolve();
      };

      api.ipc.on('kernel:process:list-response', handler);
      api.ipc.send('kernel:process:list', {});
    });
  }

  async function handleKill(args: string[]) {
    if (args.length === 0) {
      addOutput('kill: missing process ID', 'error');
      return;
    }

    const pid = parseInt(args[0], 10);
    if (isNaN(pid)) {
      addOutput('kill: invalid process ID', 'error');
      return;
    }

    return new Promise<void>(resolve => {
      let handled = false;
      const handler = (result: any) => {
        if (handled) return;
        handled = true;

        if (result.error) {
          addOutput(`kill: ${result.error}`, 'error');
        } else {
          addOutput(`Killed process ${pid}`, 'success');
        }
        resolve();
      };

      api.ipc.on('kernel:process:kill-response', handler);
      api.ipc.send('kernel:process:kill', { pid });
    });
  }

  async function handleApps() {
    return new Promise<void>(resolve => {
      let handled = false;
      const handler = (apps: any[]) => {
        if (handled) return;
        handled = true;

        if (apps.length === 0) {
          addOutput('No installed applications');
        } else {
          addOutput('APP ID           NAME');
          addOutput('------           ----');
          apps.forEach(app => {
            const id = String(app.id).padEnd(16);
            addOutput(`${id} ${app.name}`);
          });
        }
        resolve();
      };

      api.ipc.on('app:installed-apps-response', handler);
      api.ipc.send('app:get-installed-apps', {});
    });
  }

  async function handleAppLaunch(appId: string, args: string[]) {
    // First check if app exists
    return new Promise<void>(resolve => {
      let resolved = false;

      const handler = (apps: any[]) => {
        if (resolved) return;
        resolved = true;

        const app = apps.find(a => a.id === appId);
        if (!app) {
          addOutput(`${appId}: command not found`, 'error');
          resolve();
          return;
        }

        // Launch the app
        api.ipc.send('kernel:app:launch', { appId, args });
        addOutput(`Launched: ${app.name}`, 'success');
        resolve();
      };

      api.ipc.on('app:installed-apps-response', handler);
      api.ipc.send('app:get-installed-apps', {});

      // Timeout after 1 second
      setTimeout(() => {
        if (!resolved) {
          resolved = true;
          addOutput(`${appId}: command not found`, 'error');
          resolve();
        }
      }, 1000);
    });
  }

  // Resolve relative path to absolute
  function resolvePath(path: string): string {
    if (path.startsWith('/')) {
      return path;
    }
    if (path === '..') {
      const parts = state.currentDir.split('/').filter(p => p);
      parts.pop();
      return '/' + parts.join('/');
    }
    if (path === '.') {
      return state.currentDir;
    }
    if (path.startsWith('../')) {
      const parts = state.currentDir.split('/').filter(p => p);
      const pathParts = path.split('/');
      for (const part of pathParts) {
        if (part === '..') {
          parts.pop();
        } else if (part && part !== '.') {
          parts.push(part);
        }
      }
      return '/' + parts.join('/');
    }
    return state.currentDir === '/' ? `/${path}` : `${state.currentDir}/${path}`;
  }

  // Input handling
  inputEl.addEventListener('keydown', e => {
    if (e.key === 'Tab') {
      e.preventDefault();
      // TODO: Implement autocomplete
      return;
    }

    if (e.key === 'Enter') {
      const input = inputEl.value;
      inputEl.value = '';
      executeCommand(input);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (state.historyIndex > 0) {
        state.historyIndex--;
        inputEl.value = state.history[state.historyIndex];
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (state.historyIndex < state.history.length - 1) {
        state.historyIndex++;
        inputEl.value = state.history[state.historyIndex];
      } else {
        state.historyIndex = state.history.length;
        inputEl.value = '';
      }
    }
  });

  // Focus input on container click
  container.addEventListener('click', () => {
    inputEl.focus();
  });

  // Initialize
  updatePrompt();
  addOutput('WebOS Terminal v1.0');
  addOutput('Type "help" for available commands');
  addOutput('');

  // Create window
  api.ui.openWindow({
    title: 'Terminal',
    width: 800,
    height: 600,
    content: container,
  });

  // Focus input after window is created
  setTimeout(() => inputEl.focus(), 100);

  // TODO: Cleanup when onDestroy API is implemented
  // style.remove();

  // Note: Don't return anything - window is already created
}
