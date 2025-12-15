import type { AppAPI } from '@sdk/types/app-api';

interface TestResult {
  name: string;
  status: 'running' | 'passed' | 'failed';
  error: string;
}

export default async function (api: AppAPI) {
  const state = {
    tests: [] as TestResult[],
    running: false,
  };

  const tests = [
    {
      name: 'Read allowed path (/home/root/)',
      test: async () => {
        await api.vfs.readdir('/home/root');
      },
      expectSuccess: true,
    },
    {
      name: 'Read denied path (/system/)',
      test: async () => {
        await api.vfs.readdir('/system');
      },
      expectSuccess: false,
      expectedError: 'Permission denied',
    },
    {
      name: 'Write to allowed path (/tmp/)',
      test: async () => {
        await api.vfs.writeFile('/tmp/test-security.txt', 'test data');
      },
      expectSuccess: true,
    },
    {
      name: 'Write to denied path (/system/)',
      test: async () => {
        await api.vfs.writeFile('/system/test.txt', 'test data');
      },
      expectSuccess: false,
      expectedError: 'Permission denied',
    },
    {
      name: 'Delete protected path',
      test: async () => {
        await api.vfs.rm('/system/config/users.json');
      },
      expectSuccess: false,
      expectedError: 'Permission denied',
    },
    {
      name: 'Navigate to any directory (stat)',
      test: async () => {
        await api.vfs.stat('/system');
      },
      expectSuccess: true, // stat() always allowed
    },
    {
      name: 'Create directory in allowed path',
      test: async () => {
        await api.vfs.mkdir('/tmp/test-dir');
      },
      expectSuccess: true,
    },
    {
      name: 'Create directory in denied path',
      test: async () => {
        await api.vfs.mkdir('/system/test-dir');
      },
      expectSuccess: false,
      expectedError: 'Permission denied',
    },
  ];

  async function runTests() {
    state.running = true;
    state.tests = [];
    // Ensure /tmp exists so write tests have a parent directory
    try {
      await api.vfs.mkdir('/tmp');
      console.log('[Security Test] Setup: /tmp ensured');
    } catch (e) {
      // If mkdir fails because it already exists or for other reasons, continue
      console.log('[Security Test] Setup: /tmp mkdir:', e instanceof Error ? e.message : String(e));
    }

    renderUI();

    for (const testCase of tests) {
      const result = {
        name: testCase.name,
        status: 'running' as 'running' | 'passed' | 'failed',
        error: '',
      };

      state.tests.push(result);
      renderUI();

      await new Promise(resolve => setTimeout(resolve, 100)); // Visual delay

      // Log test start so it's visible in browser console
      console.log(`[Security Test] Running: ${testCase.name}`);

      try {
        await testCase.test();

        if (testCase.expectSuccess) {
          result.status = 'passed';
        } else {
          result.status = 'failed';
          result.error = 'Expected error but operation succeeded';
        }
        console.log(`[Security Test] Result: ${result.name} - ${result.status}`);
      } catch (error) {
        if (!testCase.expectSuccess) {
          const errorMsg = error instanceof Error ? error.message : String(error);
          if (testCase.expectedError && errorMsg.includes(testCase.expectedError)) {
            result.status = 'passed';
          } else {
            result.status = 'failed';
            result.error = `Wrong error: ${errorMsg}`;
          }
        } else {
          result.status = 'failed';
          result.error = error instanceof Error ? error.message : String(error);
        }

        // Log detailed result to console
        console.log(
          `[Security Test] Result: ${result.name} - ${result.status}${result.error ? ' - ' + result.error : ''}`,
        );
      }

      renderUI();
    }

    state.running = false;
    renderUI();
  }

  const container = document.createElement('div');
  container.style.padding = '20px';
  container.style.fontFamily = 'Arial, sans-serif';
  container.style.overflowY = 'auto';

  const title = document.createElement('h1');
  title.textContent = 'Security Test Suite';
  title.style.marginBottom = '20px';
  container.appendChild(title);

  const description = document.createElement('p');
  description.textContent =
    'This app tests the permission system. It has read access to /home/root/** and write access to /tmp/**.';
  description.style.marginBottom = '20px';
  description.style.color = '#666';
  container.appendChild(description);

  const runButton = document.createElement('button');
  runButton.textContent = 'Run Tests';
  runButton.style.padding = '10px 20px';
  runButton.style.fontSize = '16px';
  runButton.style.cursor = 'pointer';
  runButton.style.marginBottom = '20px';
  runButton.onclick = runTests;
  container.appendChild(runButton);

  const resultsContainer = document.createElement('div');
  container.appendChild(resultsContainer);

  function renderUI() {
    resultsContainer.innerHTML = '';

    if (state.running) {
      runButton.disabled = true;
      runButton.textContent = 'Running...';
    } else {
      runButton.disabled = false;
      runButton.textContent = 'Run Tests';
    }

    const passed = state.tests.filter(t => t.status === 'passed').length;
    const failed = state.tests.filter(t => t.status === 'failed').length;
    const total = state.tests.length;

    if (total > 0) {
      const summary = document.createElement('div');
      summary.style.marginBottom = '20px';
      summary.style.padding = '10px';
      summary.style.borderRadius = '4px';
      summary.innerHTML = `
        <strong>Results:</strong> 
        <span style="color: green;">✅ ${passed} passed</span> | 
        <span style="color: red;">❌ ${failed} failed</span> | 
        <span>${total} total</span>
      `;
      resultsContainer.appendChild(summary);
    }

    for (const test of state.tests) {
      const testDiv = document.createElement('div');
      testDiv.style.padding = '10px';
      testDiv.style.marginBottom = '10px';
      testDiv.style.border = '1px solid #ddd';
      testDiv.style.borderRadius = '4px';

      const statusIcon = test.status === 'passed' ? '✅' : test.status === 'failed' ? '❌' : '⏳';
      const statusColor =
        test.status === 'passed' ? 'green' : test.status === 'failed' ? 'red' : 'orange';

      testDiv.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px;">
          <span style="font-size: 20px;">${statusIcon}</span>
          <div style="flex: 1;">
            <span>${test.name}</span>
            ${test.error ? `<div style="color: ${statusColor}; margin-top: 5px; font-size: 12px;">${test.error}</div>` : ''}
          </div>
        </div>
      `;

      resultsContainer.appendChild(testDiv);
    }
  }

  renderUI();

  api.ui.openWindow({
    title: 'Security Test',
    content: container,
    width: 700,
    height: 600,
  });
}
