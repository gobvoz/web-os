import { describe, it, expect } from 'vitest';
import { createSourceCommand } from '@core/shell/commands/utils/source';

describe('source command (stub)', () => {
  it('returns not implemented', async () => {
    const cmd = createSourceCommand();
    const res = await cmd.execute([], { cwd: '/' });
    expect(res.stdout).toBe('not implemented yet');
  });
});
