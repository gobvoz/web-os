import { describe, it, expect } from 'vitest';
import { createAliasCommand } from '@core/shell/commands/utils/alias';

describe('alias command (stub)', () => {
  it('returns not implemented', async () => {
    const cmd = createAliasCommand();
    const res = await cmd.execute([], { cwd: '/' });
    expect(res.stdout).toBe('not implemented yet');
  });
});
