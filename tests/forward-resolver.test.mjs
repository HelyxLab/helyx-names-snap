import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DeadlineExceeded } from '../dist/test/src/execution-budget.js';
import { resolveVerifiedForward } from '../dist/test/src/forward-resolver.js';

import { block, digestBuffer, fixtureRuntime, hash, mockDigest, mockRegistry, now, quantity, rejects } from './fixtures/verified-registry.mjs';

const name = 'a.gl1';
const zeroResult = '0x' + '0'.repeat(64);
const recipient = '0x' + 'aB'.repeat(20);
const result = '0x' + '0'.repeat(24) + recipient.slice(2);
const otherResult = '0x' + '0'.repeat(24) + 'ef'.repeat(20);
const expectedData = '0x461a4478' + '0'.repeat(62) + '20'
  + '0'.repeat(63) + '1' + '61' + '0'.repeat(62);

function mockLookup(context, overrides = {}) {
  return mockRegistry(context, overrides, [[expectedData, overrides.forward ?? [result, result.toLowerCase()]]]);
}

test('rejects invalid names before any network or digest work', async (context) => {
  const { fetch } = mockLookup(context);
  const digest = mockDigest(context);
  for (const name of [null, 3, 'a', 'A.gl1', 'x.eth', 'x.gl1\n', 'x.y.gl1', '-a.gl1', 'z'.repeat(64) + '.gl1']) {
    await rejects(resolveVerifiedForward(name), 'invalid-resolve-name');
  }
  assert.equal(fetch.mock.callCount(), 0);
  assert.equal(digest.mock.callCount(), 0);
});

test('verifies each provider runtime before sending calldata and rechecks before delivering an address', async (context) => {
  context.mock.method(Date, 'now', () => now * 1000);
  const { calls } = mockLookup(context);
  const entered = Promise.withResolvers();
  const release = Promise.withResolvers();
  let hashed = 0;
  const digest = mockDigest(context, () => {
    if (++hashed === 2) {
      entered.resolve();
      return release.promise;
    }
    return digestBuffer.slice(0);
  });
  const pending = resolveVerifiedForward(name);
  await entered.promise;
  assert.equal(digest.mock.callCount(), 2);
  assert.equal(calls.length, 8);
  assert.equal(calls.some(({ method }) => method === 'eth_call'), false);
  release.resolve(digestBuffer.slice(0));

  assert.deepEqual(await pending, { address: recipient.toLowerCase(), block });
  assert.deepEqual(calls.map(({ id }) => id), Array.from({ length: 12 }, (_, index) => index + 1));
  assert.deepEqual(calls.slice(6).map(({ method }) => method), [
    'eth_getCode', 'eth_getCode', 'eth_call', 'eth_call', 'eth_getBlockByNumber', 'eth_getBlockByNumber',
  ]);
});

test('rejects wrong chain, stale or inconsistent selection, and an unavailable head', async (context) => {
  context.mock.method(Date, 'now', () => now * 1000);
  for (const [overrides, reason, requests] of [
    [{ chain: ['0x1', '0x1d'] }, 'wrong-chain', 2],
    [{ heads: [block, { ...block, timestamp: quantity(now - 61) }] }, 'stale-block', 4],
    [{ selected: [block, { ...block, hash: hash('3') }] }, 'block-disagreement', 6],
    [{ heads: [block, undefined] }, 'fetch-failed', 4],
  ]) {
    await context.test(reason, async (sub) => {
      const { fetch } = mockLookup(sub, overrides);
      const digest = mockDigest(sub);
      await rejects(resolveVerifiedForward(name), reason);
      assert.equal(fetch.mock.callCount(), requests);
      assert.equal(digest.mock.callCount(), 0);
    });
  }
});

test('rejects mismatched, missing, malformed or unverifiable runtime without sending a name', async (context) => {
  context.mock.method(Date, 'now', () => now * 1000);
  for (const [overrides, reason] of [
    [{ runtime: [fixtureRuntime, '0x6080ac'] }, 'runtime-mismatch'],
    [{ runtime: ['0x6080ac', fixtureRuntime] }, 'runtime-mismatch'],
    [{ runtime: ['0x6080ac', '0x6080ac'] }, 'runtime-mismatch'],
    [{ runtime: [fixtureRuntime, '0x'] }, 'invalid-runtime-code'],
    [{ runtime: [fixtureRuntime, '0x0000'] }, 'invalid-runtime-code'],
    [{ runtime: [fixtureRuntime, '0x0'] }, 'invalid-result'],
    [{ runtime: [fixtureRuntime, undefined] }, 'fetch-failed'],
    [{ runtime: [fixtureRuntime, (id) => Response.json({
      jsonrpc: '2.0', id, error: { code: -32000, message: 'private-revert-data' },
    })] }, 'rpc-rejected'],
    [{}, 'runtime-digest-failed'],
  ]) {
    await context.test(reason, async (sub) => {
      const { calls } = mockLookup(sub, overrides);
      mockDigest(sub, reason === 'runtime-digest-failed'
        ? () => { throw new Error('private-host-data'); }
        : undefined);
      await rejects(resolveVerifiedForward(name), reason);
      assert.equal(calls.length, 8);
      assert.equal(calls.some(({ method }) => method === 'eth_call'), false);
    });
  }
});

test('rejects provider disagreement, malformed call data or unavailability before the final block check', async (context) => {
  context.mock.method(Date, 'now', () => now * 1000);
  for (const [forward, reason] of [
    [[result, otherResult], 'forward-disagreement'],
    [[result, zeroResult], 'forward-disagreement'],
    [[zeroResult, result], 'forward-disagreement'],
    [[result, '0x'], 'invalid-resolve-result'],
    [[result, '0x1' + result.slice(3)], 'invalid-resolve-result'],
    [[result, result + '00'], 'invalid-resolve-result'],
    [[result, (id) => Response.json({ jsonrpc: '2.0', id: id + 1, result })], 'invalid-envelope'],
    [[result, undefined], 'fetch-failed'],
  ]) {
    await context.test(reason, async (sub) => {
      const { fetch } = mockLookup(sub, { forward });
      mockDigest(sub);
      await rejects(resolveVerifiedForward(name), reason);
      assert.equal(fetch.mock.callCount(), 10);
    });
  }
});

test('rechecks unanimous zero and rejects changed or unavailable canonical evidence after calls', async (context) => {
  context.mock.method(Date, 'now', () => now * 1000);
  const changed = { ...block, hash: hash('3') };
  for (const [forward, recheck, reason] of [
    [[zeroResult, zeroResult], [block, block], null],
    [[result, result], [block, changed], 'canonical-block-changed'],
    [[result, result], [changed, changed], 'canonical-block-changed'],
    [[result, result], [block, undefined], 'fetch-failed'],
    [[zeroResult, zeroResult], [block, changed], 'canonical-block-changed'],
  ]) {
    await context.test(reason ?? 'verified absence', async (sub) => {
      const { fetch } = mockLookup(sub, { forward, recheck });
      mockDigest(sub);
      const pending = resolveVerifiedForward(name);
      if (reason) await rejects(pending, reason);
      else assert.deepEqual(await pending, { address: null, block });
      assert.equal(fetch.mock.callCount(), 12);
    });
  }
});

test('rejects evidence that becomes stale during digest verification or the final read', async (context) => {
  for (const duringRecheck of [false, true]) {
    await context.test(duringRecheck ? 'final read' : 'digest', async (sub) => {
      let clock = now * 1000;
      sub.mock.method(Date, 'now', () => clock);
      const old = { ...block, timestamp: quantity(now - 60) };
      const expireEvidence = () => { clock = (now + 1) * 1000; };
      const { fetch } = mockLookup(sub, {
        heads: [old, old], selected: [old, old], recheck: [old, (id) => {
          expireEvidence();
          return Response.json({ jsonrpc: '2.0', id, result: old });
        }],
      });
      mockDigest(sub, () => {
        if (!duringRecheck) expireEvidence();
        return digestBuffer.slice(0);
      });
      await rejects(resolveVerifiedForward(name), 'stale-block');
      assert.equal(fetch.mock.callCount(), duringRecheck ? 12 : 8);
    });
  }
});

test('discards work finishing after the shared deadline in digest, forward and recheck phases', async (context) => {
  for (const [stage, requests] of [['digest', 8], ['forward', 10], ['recheck', 12]]) {
    await context.test(stage, async (sub) => {
      let clock = now * 1000;
      sub.mock.method(Date, 'now', () => clock);
      const entered = Promise.withResolvers();
      const release = Promise.withResolvers();
      const delay = (value) => {
        entered.resolve();
        return release.promise.then(() => value);
      };
      const { fetch } = mockLookup(sub, {
        forward: stage === 'forward'
          ? [result, (id) => delay(Response.json({ jsonrpc: '2.0', id, result }))]
          : undefined,
        recheck: stage === 'recheck'
          ? [block, (id) => delay(Response.json({ jsonrpc: '2.0', id, result: block }))]
          : undefined,
      });
      mockDigest(sub, () => stage === 'digest' ? delay(digestBuffer.slice(0)) : digestBuffer.slice(0));
      const pending = resolveVerifiedForward(name);
      await entered.promise;
      clock += 5_000;
      release.resolve();
      await assert.rejects(pending, DeadlineExceeded);
      assert.equal(fetch.mock.callCount(), requests);
    });
  }
});
