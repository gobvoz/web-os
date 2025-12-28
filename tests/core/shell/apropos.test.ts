import { describe, it, expect } from 'vitest';
import { createAproposCommand } from '@core/shell/commands/help/apropos';

describe('apropos command (stub)', () => {
  it('returns not implemented', async () => {
    const cmd = createAproposCommand();
    const res = await cmd.execute([], { cwd: '/' });
    expect(res.stdout).toBe('not implemented yet');
  });
});
