import { describe, it, expect } from 'vitest';
import { createTeeCommand } from '@core/shell/commands/text/tee';

describe('tee command', () => {
  it('echoes stdin when no files provided', async () => {
    const cmd = createTeeCommand();
    const res = await cmd.execute([], { cwd: '/', stdin: 'a\nb\n' });
    expect(res.stdout).toBe('a\nb');
    expect(res.stderr).toBe('');
  });

  it('returns warning when files provided', async () => {
    const cmd = createTeeCommand();
    const res = await cmd.execute(['out.txt'], { cwd: '/', stdin: 'x\n' });
    expect(res.stdout).toBe('x');
    expect(res.stderr).toContain('not supported');
  });
});
