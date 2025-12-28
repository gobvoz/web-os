import { describe, it, expect } from 'vitest';
import { createLessCommand } from '@core/shell/commands/utils/less';

describe('less command', () => {
  it('returns stdin content', async () => {
    const cmd = createLessCommand();
    const res = await cmd.execute([], { cwd: '/', stdin: 'one\ntwo\n' });
    expect(res.stdout).toBe('one\ntwo');
  });
});
