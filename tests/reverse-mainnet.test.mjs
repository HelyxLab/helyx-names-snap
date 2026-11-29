import { test } from 'node:test';
import { resolveVerifiedReverse } from '../dist/test/src/reverse-resolver.js';

const fixtures = [
  { tag: 'primary', account: '0x2700fc08b43736222d2044360e13d1659e4ffa26', expected: 'helyx.gl1' },
  { tag: 'no primary', account: '0x0000000000000000000000000000000000000001', expected: null },
];

for (const { tag, account, expected } of fixtures) {
  test(`mainnet reverse smoke (${tag})`, async (context) => {
    const started = performance.now();
    let observation;
    try {
      observation = await resolveVerifiedReverse(account);
    } catch {
      throw new Error(`Verification rejected after ${Math.round(performance.now() - started)} ms.`);
    }
    context.diagnostic(`Verified at ${observation.block.number} (${observation.block.hash}) in ${Math.round(performance.now() - started)} ms.`);
    if (observation.name !== expected) throw new Error('The verified result differs from the fixture expectation.');
  });
}
