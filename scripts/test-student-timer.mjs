import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = readFileSync(new URL('../src/utils/testTimer.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { testDeadline, remainingSeconds } = await import('data:text/javascript,' + encodeURIComponent(outputText));

test('background tabs catch up to the original deadline and stop at zero', () => {
    const deadline = testDeadline('2', 500);
    assert.equal(remainingSeconds(deadline, 500), 120);
    assert.equal(remainingSeconds(deadline, 90_550), 30);
    assert.equal(remainingSeconds(deadline, 120_500), 0);
    assert.equal(remainingSeconds(deadline, 180_500), 0);
});

test('fractional minutes yield whole seconds and invalid durations stay untimed', () => {
    assert.equal(remainingSeconds(testDeadline(0.125, 0), 0), 8);
    for (const minutes of [undefined, '', 0, -1, 'x', Infinity]) assert.equal(testDeadline(minutes, 0), null);
});
