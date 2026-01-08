export default function mount(api) {
  // Check if we should crash during mount (set by previous instance)
  const shouldCrashOnMount = sessionStorage.getItem('crash-test-crash-on-mount') === 'true';
  sessionStorage.removeItem('crash-test-crash-on-mount'); // Clear flag

  if (shouldCrashOnMount) {
    console.log('[CrashTest] CRASHING DURING MOUNT! This should trigger recovery dialog.');
    throw new Error('☠️ APP CRASHED DURING INITIALIZATION - Recovery dialog should appear');
  }

  const container = document.createElement('div');
  container.style.overflow = 'auto';

  container.innerHTML = `
    <div style="padding: 20px; font-family: system-ui;">
      <h2>🧪 Error Handling Test Suite</h2>
      <p style="color: #666; margin-bottom: 20px;">
        Test the error recovery and global error handling systems.
      </p>

      <div style="display: flex; flex-direction: column; gap: 10px; max-width: 400px;">
        <button id="crash-app" style="padding: 12px; background: #c0392b; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 14px; font-weight: 600; text-transform: uppercase;">
          ☠️ CRASH ON NEXT START (Recovery Test)
        </button>

        <p style="font-size: 12px; color: #666; margin: 0; padding: 0 10px;">
          This will close the app and make it crash during initialization on next start, triggering the recovery dialog.
        </p>

        <hr style="margin: 10px 0; border: none; border-top: 2px dashed #ccc;">

        <button id="sync-error" style="padding: 12px; background: #e74c3c; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 14px; font-weight: 500;">
          💥 Throw Synchronous Error
        </button>

        <button id="async-error" style="padding: 12px; background: #e67e22; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 14px; font-weight: 500;">
          ⏱️ Throw Async Error (Promise)
        </button>

        <button id="unhandled-rejection" style="padding: 12px; background: #f39c12; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 14px; font-weight: 500;">
          🔥 Unhandled Promise Rejection
        </button>

        <button id="timeout-error" style="padding: 12px; background: #9b59b6; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 14px; font-weight: 500;">
          ⏰ Error in setTimeout
        </button>

        <button id="null-error" style="padding: 12px; background: #3498db; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 14px; font-weight: 500;">
          🚫 Null Reference Error
        </button>

        <button id="stack-overflow" style="padding: 12px; background: #1abc9c; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 14px; font-weight: 500;">
          🔄 Stack Overflow (Recursion)
        </button>
      </div>

      <div style="margin-top: 30px; padding: 15px; background: #333333; border-radius: 6px; font-size: 13px; line-height: 1.6;">
        <strong>Expected Behavior:</strong>
        <ul style="margin: 10px 0; padding-left: 20px;">
          <li>App should crash when you click a button</li>
          <li>You'll see a notification about the crash</li>
          <li>A dialog will ask if you want to restart</li>
          <li>After 3 crashes in 60 seconds, app will be terminated</li>
          <li>Check browser console for detailed logs</li>
        </ul>
      </div>

      <div id="crash-count" style="margin-top: 15px; padding: 10px; background: #333333; border: 2px solid #3498db; border-radius: 6px; text-align: center; font-weight: bold;">
        This instance: Crash #<span id="count">0</span>
      </div>
    </div>
  `;

  // Track crash count in sessionStorage
  let crashCount = 0;
  try {
    crashCount = parseInt(sessionStorage.getItem('crash-test-count') || '0', 10);
    crashCount++;
    sessionStorage.setItem('crash-test-count', crashCount.toString());
  } catch (e) {
    console.warn('[CrashTest] sessionStorage not available:', e);
    crashCount = 1;
  }

  const countEl = container.querySelector('#count');
  if (countEl) {
    countEl.textContent = crashCount;
  }

  console.log(`[CrashTest] Started - Instance #${crashCount}`);

  // Create window with content first
  const win = api.ui.openWindow({
    title: 'Crash Test',
    width: 500,
    height: 700,
    content: container,
  });

  // CRASH APP - Set flag to crash on next mount, then close window
  const crashBtn = container.querySelector('#crash-app');
  if (crashBtn) {
    crashBtn.addEventListener('click', () => {
      console.log('[CrashTest] Setting crash flag for next start...');
      sessionStorage.setItem('crash-test-crash-on-mount', 'true');
      // Close this window - user will need to reopen the app
      api.ipc.send('ui:window:destroy', { id: win.id });
      console.log('[CrashTest] Window closed. Reopen the app to trigger crash during mount.');
    });
  }

  // Synchronous error - this will be caught by window.onerror, not AppProcess
  // To actually crash the app, we need to throw from the mount function itself
  const syncBtn = container.querySelector('#sync-error');
  if (syncBtn) {
    syncBtn.addEventListener('click', async () => {
      console.log('[CrashTest] Throwing synchronous error...');
      // Use Promise.reject to crash the app properly
      await Promise.reject(new Error('💥 BOOM! Synchronous error thrown'));
    });
  }

  // Async error (rejected promise)
  const asyncBtn = container.querySelector('#async-error');
  if (asyncBtn) {
    asyncBtn.addEventListener('click', async () => {
      console.log('[CrashTest] Throwing async error...');
      await Promise.reject(new Error('⏱️ Async promise rejection'));
    });
  }

  // Unhandled promise rejection
  const unhandledBtn = container.querySelector('#unhandled-rejection');
  if (unhandledBtn) {
    unhandledBtn.addEventListener('click', () => {
      console.log('[CrashTest] Creating unhandled rejection...');
      Promise.reject(new Error('🔥 Unhandled promise rejection'));
    });
  }

  // Error in setTimeout
  const timeoutBtn = container.querySelector('#timeout-error');
  if (timeoutBtn) {
    timeoutBtn.addEventListener('click', () => {
      console.log('[CrashTest] Scheduling error in setTimeout...');
      setTimeout(() => {
        throw new Error('⏰ Error thrown in setTimeout callback');
      }, 100);
    });
  }

  // Null reference error
  const nullBtn = container.querySelector('#null-error');
  if (nullBtn) {
    nullBtn.addEventListener('click', () => {
      console.log('[CrashTest] Triggering null reference...');
      const obj = null;
      console.log(obj.property); // Will throw TypeError
    });
  }

  // Stack overflow
  const overflowBtn = container.querySelector('#stack-overflow');
  if (overflowBtn) {
    overflowBtn.addEventListener('click', () => {
      console.log('[CrashTest] Starting infinite recursion...');
      function recurse() {
        recurse();
      }
      recurse();
    });
  }

  return win;
}
