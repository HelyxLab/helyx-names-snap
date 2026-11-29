import { test } from 'node:test';
import { resolveVerifiedForward } from '../dist/test/src/forward-resolver.js';

const fixtures = [
  { tag: 'registered', name: 'helyx.gl1', expected: '0x2700fc08b43736222d2044360e13d1659e4ffa26' },
  { tag: 'unregistered', name: 'm844-unregistered-9e3db7c4a186502f.gl1', expected: null },
];

for (const { tag, name, expected } of fixtures) {
  test(`mainnet forward smoke (${tag})`, async (context) => {
    const started = performance.now();
    let observation;
    try {
      observation = await resolveVerifiedForward(name);
    } catch {
      throw new Error(`Verification rejected after ${Math.round(performance.now() - started)} ms.`);
    }
    context.diagnostic(`Verified at ${observation.block.number} (${observation.block.hash}) in ${Math.round(performance.now() - started)} ms.`);
    if (observation.address !== expected) throw new Error('The verified result differs from the fixture expectation.');
  });
}
