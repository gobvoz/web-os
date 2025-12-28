import { describe, it, expect } from 'vitest';
import { createCutCommand } from '@core/shell/commands/text/cut';

describe('cut command', () => {
  it('extracts fields with -f from stdin', async () => {
    const cmd = createCutCommand();
    const input = 'a\tb\tc\n1\t2\t3\n';
    const res = await cmd.execute(['-f', '2'], { cwd: '/', stdin: input });
    expect(res.stdout).toBe('b\n2');
  });
});
