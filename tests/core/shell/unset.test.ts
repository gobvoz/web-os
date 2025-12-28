import { describe, it, expect } from 'vitest';
import { createUnsetCommand } from '@core/shell/commands/utils/unset';

describe('unset command (stub)', () => {
  it('returns not implemented', async () => {
    const cmd = createUnsetCommand();
    const res = await cmd.execute([], { cwd: '/' });
    expect(res.stdout).toBe('not implemented yet');
  });
});
