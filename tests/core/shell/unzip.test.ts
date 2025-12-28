import { describe, it, expect } from 'vitest';
import { createUnzipCommand } from '@core/shell/commands/archive/unzip';

describe('unzip command (stub)', () => {
  it('returns not implemented', async () => {
    const cmd = createUnzipCommand();
    const res = await cmd.execute([], { cwd: '/' });
    expect(res.stdout).toBe('not implemented yet');
  });
});
