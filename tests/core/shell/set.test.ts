import { describe, it, expect } from 'vitest';
import { createSetCommand } from '@core/shell/commands/utils/set';

describe('set command (stub)', () => {
  it('returns not implemented', async () => {
    const cmd = createSetCommand();
    const res = await cmd.execute([], { cwd: '/' });
    expect(res.stdout).toBe('not implemented yet');
  });
});
