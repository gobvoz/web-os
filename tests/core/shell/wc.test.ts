import { describe, it, expect } from 'vitest';
import { createWcCommand } from '@core/shell/commands/text/wc';

describe('wc command', () => {
  it('counts lines, words and bytes from stdin', async () => {
    const cmd = createWcCommand();
    const input = 'hello world\nfoo\n';
    const res = await cmd.execute([], { cwd: '/', stdin: input });
    expect(res.stdout).toBe('2 3 16');
  });
});
