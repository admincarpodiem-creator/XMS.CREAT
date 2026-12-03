import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lint } from './helpers/visible-text.mjs';

const FILES = ['content', 'public', 'layout', 'workspace', 'cv', 'letter', 'examples', 'app', 'companies', 'offers', 'pro'].map(f => `assets/js/${f}.js`);
for (const f of FILES) {
  test(`typographie française : ${f}`, () => {
    const issues = lint(readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
    assert.deepEqual(issues, [], `${issues.length} problème(s)\n` + issues.slice(0, 15).join('\n'));
  });
}
