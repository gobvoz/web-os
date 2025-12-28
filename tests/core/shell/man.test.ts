import { describe, it, expect } from 'vitest';
import { createManCommand } from '@core/shell/commands/help/man';

describe('man command (stub)', () => {
  it('returns not implemented', async () => {
    const cmd = createManCommand();
    const res = await cmd.execute([], { cwd: '/' });
    expect(res.stdout).toBe('not implemented yet');
  });
});
