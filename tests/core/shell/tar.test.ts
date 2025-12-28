import { describe, it, expect } from 'vitest';
import { createTarCommand } from '@core/shell/commands/archive/tar';

describe('tar command (stub)', () => {
  it('returns not implemented', async () => {
    const cmd = createTarCommand();
    const res = await cmd.execute([], { cwd: '/' });
    expect(res.stdout).toBe('not implemented yet');
  });
});
