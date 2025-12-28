import { describe, it, expect } from 'vitest';
import { createSortCommand } from '@core/shell/commands/text/sort';

describe('sort command', () => {
  it('sorts lines from stdin', async () => {
    const cmd = createSortCommand();
    const input = 'banana\napple\ncherry\n';
    const res = await cmd.execute([], { cwd: '/', stdin: input });
    expect(res.stdout).toBe('apple\nbanana\ncherry');
  });
});
