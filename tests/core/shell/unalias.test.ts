import { describe, it, expect } from 'vitest';
import { createUnaliasCommand } from '@core/shell/commands/utils/unalias';

describe('unalias command (stub)', () => {
  it('returns not implemented', async () => {
    const cmd = createUnaliasCommand();
    const res = await cmd.execute([], { cwd: '/' });
    expect(res.stdout).toBe('not implemented yet');
  });
});
