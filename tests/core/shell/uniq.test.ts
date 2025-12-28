import { describe, it, expect } from 'vitest';
import { createUniqCommand } from '@core/shell/commands/text/uniq';

describe('uniq command', () => {
  it('collapses adjacent duplicate lines', async () => {
    const cmd = createUniqCommand();
    const input = 'a\na\nb\nb\nc\n';
    const res = await cmd.execute([], { cwd: '/', stdin: input });
    expect(res.stdout).toBe('a\nb\nc');
  });
});
