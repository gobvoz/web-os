/**
 * Counter App with Scheduler
 * Demonstrates throttle, debounce, and batch updates
 */

export default function (sandbox: any) {
  const { scheduler } = sandbox;

  const win = sandbox.ui.openWindow({
    title: 'Advanced Counter',
    width: 400,
    height: 300,
  });

  const container = document.createElement('div');

  // Counter state
  let count = 0;
  let rapidClicks = 0;

  // Display elements
  const countDisplay = document.createElement('div');
  countDisplay.style.cssText = 'font-size: 48px; text-align: center;';
  countDisplay.textContent = '0';

  const rapidDisplay = document.createElement('div');
  rapidDisplay.style.cssText =
    'font-size: 14px; color: #666; text-align: center; margin-bottom: 20px;';
  rapidDisplay.textContent = 'Rapid clicks: 0';

  // Buttons
  const buttonContainer = document.createElement('div');
  buttonContainer.style.cssText =
    'display: flex; gap: 10px; flex-wrap: wrap; justify-content: center;';

  // Regular increment
  const incButton = document.createElement('button');
  incButton.textContent = '+1';

  incButton.onclick = () => {
    count++;
    rapidClicks++;
    updateDisplay();
    debouncedSave();
  };

  // Throttled increment (max once per 500ms)
  const throttledInc = scheduler.throttle(() => {
    count++;
    updateDisplay();
    debouncedSave();
  }, 500);

  const throttledButton = document.createElement('button');
  throttledButton.textContent = '⏱️ Throttled +1';
  throttledButton.title = 'Max once per 500ms';
  throttledButton.onclick = throttledInc;

  // Rapid increment (tests batching)
  const rapidButton = document.createElement('button');
  rapidButton.textContent = '⚡ +10 Fast';
  rapidButton.onclick = () => {
    // Batch 10 updates into single frame
    const operations = Array.from({ length: 10 }, () => () => {
      count++;
    });

    scheduler.batchUpdates([...operations, () => updateDisplay(), () => debouncedSave()]);
  };

  // Reset with animation
  const resetButton = document.createElement('button');
  resetButton.textContent = '🔄 Reset';
  resetButton.onclick = () => {
    animateReset();
    debouncedSave();
  };

  // Debounced save (saves only after user stops clicking for 1s)
  const debouncedSave = scheduler.debounce(() => {
    console.log(`💾 Auto-saved: count=${count}, rapidClicks=${rapidClicks}`);
    const status = document.createElement('div');
    status.textContent = '✓ Saved';
    status.style.cssText =
      'position: absolute; bottom: 10px; right: 10px; padding: 5px 10px; background: #4CAF50; color: white; border-radius: 4px; font-size: 12px;';
    container.appendChild(status);
    setTimeout(() => status.remove(), 2000);
  }, 3000);

  // Update display
  function updateDisplay() {
    countDisplay.textContent = count.toString();
    rapidDisplay.textContent = `Rapid clicks: ${rapidClicks}`;
  }

  // Animate reset
  function animateReset() {
    const steps = 20;
    const startCount = count;
    let currentStep = 0;

    const animate = () => {
      currentStep++;
      count = Math.floor(startCount * (1 - currentStep / steps));
      updateDisplay();

      if (currentStep < steps) {
        scheduler.requestAnimationFrame(animate);
      } else {
        count = 0;
        rapidClicks = 0;
        updateDisplay();
      }
    };

    scheduler.requestAnimationFrame(animate);
  }

  // Info section
  const info = document.createElement('div');
  info.style.cssText = 'padding: 15px; font-size: 12px; line-height: 1.6;';
  info.innerHTML = `
    <strong>Scheduler Demo:</strong><br>
    • +1: Normal increment with debounced save<br>
    • ⏱️ Throttled +1: Max once per 500ms<br>
    • ⚡ +10 Fast: Batches 10 updates in single frame<br>
    • 🔄 Reset: Animated using RAF<br>
    • "Auto-save" after 3s of inactivity
  `;

  // Assemble UI
  buttonContainer.appendChild(incButton);
  buttonContainer.appendChild(throttledButton);
  buttonContainer.appendChild(rapidButton);
  buttonContainer.appendChild(resetButton);

  container.appendChild(countDisplay);
  container.appendChild(rapidDisplay);
  container.appendChild(buttonContainer);
  container.appendChild(info);

  win.state.value = container;
  sandbox.ui.updateWindowContent(win.id, container);
}
