import { describe, it, expect } from 'vitest';
import { createSleepCommand } from '@core/shell/commands/process/sleep';

describe('sleep command', () => {
  it('waits for a short time and exits 0', async () => {
    const cmd = createSleepCommand();
    const res = await cmd.execute(['0.01'], { cwd: '/' });
    expect(res.exitCode).toBe(0);
  });
});
