import { describe, it, expect } from 'vitest';
import { createTailCommand } from '@core/shell/commands/text/tail';

describe('tail command', () => {
  it('returns last lines from stdin', async () => {
    const cmd = createTailCommand();
    const input = '1\n2\n3\n4\n5\n';
    const res = await cmd.execute(['-n', '2'], { cwd: '/', stdin: input });
    expect(res.stdout).toBe('4\n5');
  });
});
