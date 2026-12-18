import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const parent = '..';
const projectModule = (...segments) => new URL([parent, ...segments].join('/'), import.meta.url);
const { analyzeText } = await import(projectModule('scripts', 'analyze.mjs'));
const fixture = await readFile(path.join(root, 'tests', 'fixtures', 'human-sample-en.txt'), 'utf8');
const documentOfSize = (bytes) => fixture.repeat(Math.ceil(bytes / fixture.length)).slice(0, bytes);

// Nominal budgets are 1 s for 12 KB and 5 s for 1 MB; the assertion allows 2x for runner variance.
test('analyzer stays inside the 12 KB and 1 MB time budgets', () => {
  for (const [label, size, budgetMs] of [['12 KB', 12 * 1024, 2000], ['1 MB', 1024 * 1024, 10000]]) {
    const started = performance.now();
    const report = analyzeText(documentOfSize(size), { language: 'en' });
    const elapsed = performance.now() - started;
    assert.ok(report.metrics.sentenceCount > 100, `${label}: analysis did not run`);
    assert.ok(elapsed < budgetMs, `${label}: ${elapsed.toFixed(1)} ms exceeds the ${budgetMs} ms budget (nominal limit with 2x runner tolerance)`);
    console.log(`perf guard ${label}: ${elapsed.toFixed(1)} ms (budget ${budgetMs} ms)`);
  }
});
