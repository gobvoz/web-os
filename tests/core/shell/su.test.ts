import { describe, it, expect } from 'vitest';
import { createSuCommand } from '@core/shell/commands/users/su';

describe('su command (stub)', () => {
  it('returns not implemented', async () => {
    const cmd = createSuCommand();
    const res = await cmd.execute([], { cwd: '/' });
    expect(res.stdout).toBe('not implemented yet');
  });
});
