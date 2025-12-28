import { describe, it, expect } from 'vitest';
import { createZipCommand } from '@core/shell/commands/archive/zip';

describe('zip command (stub)', () => {
  it('returns not implemented', async () => {
    const cmd = createZipCommand();
    const res = await cmd.execute([], { cwd: '/' });
    expect(res.stdout).toBe('not implemented yet');
  });
});
