import { describe, it, expect } from 'vitest';
import { createExportCommand } from '@core/shell/commands/utils/export';

describe('export command (stub)', () => {
  it('returns not implemented', async () => {
    const cmd = createExportCommand();
    const res = await cmd.execute([], { cwd: '/' });
    expect(res.stdout).toBe('not implemented yet');
  });
});
