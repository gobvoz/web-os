import { describe, it, expect } from 'vitest';
import { createExitCommand } from '@core/shell/commands/utils/exit';

describe('exit command (stub)', () => {
  it('returns not implemented', async () => {
    const cmd = createExitCommand();
    const res = await cmd.execute([], { cwd: '/' });
    expect(res.stdout).toBe('not implemented yet');
  });
});
