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
    // Always execute via central shell
    const commandLine = [command, ...args].join(' ');
    const result = await api.shell.execute(commandLine, { cwd: state.currentDir });

    if (command === 'clear') {
      outputEl.innerHTML = '';
    }

    if (result.exitCode === 127) {
      // Command not found in shell, try to launch as application
      await handleAppLaunch(command, args);
    } else {
      // Show shell command output
      if (result.stdout) addOutput(result.stdout);
      if (result.stderr) addOutput(result.stderr, 'error');

      // Update current directory from shell state (e.g., after `cd`)
      try {
        const cwd = api.shell.getCwd();
        if (cwd && cwd !== state.currentDir) {
          state.currentDir = cwd;
          updatePrompt();
        }
      } catch (e) {
        // ignore
      }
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
