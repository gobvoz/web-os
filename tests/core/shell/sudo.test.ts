import { describe, it, expect } from 'vitest';
import { createSudoCommand } from '@core/shell/commands/users/sudo';

describe('sudo command (stub)', () => {
  it('returns not implemented', async () => {
    const cmd = createSudoCommand();
    const res = await cmd.execute([], { cwd: '/' });
    expect(res.stdout).toBe('not implemented yet');
  });
});
