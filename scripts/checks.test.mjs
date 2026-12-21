import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { lineCount, MAX_LINES, oversized } from './lib/file-size.mjs';

const lines = (n) => 'x\n'.repeat(n);

describe('file size', () => {
  it('counts lines with and without a final newline', () => {
    assert.equal(lineCount(''), 0);
    assert.equal(lineCount('a'), 1);
    assert.equal(lineCount('a\nb\n'), 2);
  });

  it('allows exactly the limit and refuses one more', () => {
    assert.deepEqual(oversized([{ path: 'src/a.ts', text: lines(MAX_LINES) }]), []);
    assert.deepEqual(oversized([{ path: 'src/a.ts', text: lines(MAX_LINES + 1) }]), [{ path: 'src/a.ts', lines: MAX_LINES + 1 }]);
  });

  it('skips the lock file', () => {
    assert.deepEqual(oversized([{ path: 'package-lock.json', text: lines(MAX_LINES + 1) }]), []);
  });
});

