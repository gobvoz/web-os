import { describe, it, expect } from 'vitest';
import { createPkgCommand } from '@core/shell/commands/pkg/pkg';

describe('pkg command (stub)', () => {
  it('returns not implemented', async () => {
    const cmd = createPkgCommand();
    const res = await cmd.execute([], { cwd: '/' });
    expect(res.stdout).toBe('not implemented yet');
  });
});
