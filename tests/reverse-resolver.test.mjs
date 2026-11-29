import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DeadlineExceeded } from '../dist/test/src/execution-budget.js';
import { resolveVerifiedReverse } from '../dist/test/src/reverse-resolver.js';
import { block, digestBuffer, fixtureRuntime, hash, mockDigest, mockRegistry, now, quantity, rejects } from './fixtures/verified-registry.mjs';

const account = '0x' + 'aB'.repeat(20);
const zeroAddress = '0x' + '0'.repeat(40);
const reverseData = '0x9af8b7aa' + '0'.repeat(24) + account.slice(2).toLowerCase();
const forwardData = '0x461a4478' + '0'.repeat(62) + '20'
  + '0'.repeat(63) + '1' + '61' + '0'.repeat(62);
const accountResult = '0x' + '0'.repeat(24) + account.slice(2);
const otherResult = '0x' + '0'.repeat(24) + 'cd'.repeat(20);
const zeroResult = '0x' + '0'.repeat(64);

function nameResult(name) {
  const data = Buffer.from(name);
  const padded = Math.ceil(data.length / 32) * 64;
  return '0x' + '20'.padStart(64, '0') + data.length.toString(16).padStart(64, '0')
    + data.toString('hex').padEnd(padded, '0');
}

const primary = nameResult('a.gl1');
const empty = nameResult('');

function mockLookup(context, overrides = {}) {
  const reverse = overrides.reverse ?? [primary, primary];
  const forward = overrides.forward ?? [accountResult, accountResult.toLowerCase()];
  const reads = [[reverseData, reverse]];
  if (reverse.some((result) => result !== empty)) reads.push([forwardData, forward]);
  return mockRegistry(context, overrides, reads);
}

function rpcResult(id, result) {
  return Response.json({ jsonrpc: '2.0', id, result });
}

test('rejects invalid and zero addresses without contacting either RPC', async (context) => {
  const { fetch } = mockLookup(context);
  const digest = mockDigest(context);
  for (const invalid of [null, {}, zeroAddress, '0x1', account + '\n', '0X' + account.slice(2)]) {
    await rejects(resolveVerifiedReverse(invalid), 'invalid-reverse-address');
  }
  assert.equal(fetch.mock.callCount(), 0);
  assert.equal(digest.mock.callCount(), 0);
});

test('verifies the primary name and its forward mapping with one runtime check pair and one block pin', async (context) => {
  context.mock.method(Date, 'now', () => now * 1000);
  const entered = Promise.withResolvers();
  const release = Promise.withResolvers();
  let digests = 0;
  const digest = mockDigest(context, () => {
    if (++digests === 2) {
      entered.resolve();
      return release.promise;
    }
    return digestBuffer.slice(0);
  });
  const { calls } = mockLookup(context, { reverse: [primary, '0x' + primary.slice(2).toUpperCase()] });
  const pending = resolveVerifiedReverse(account);
  await entered.promise;
  assert.equal(calls.length, 8);
  assert.equal(calls.some(({ method }) => method === 'eth_call'), false);
  release.resolve(digestBuffer.slice(0));
  assert.deepEqual(await pending, { name: 'a.gl1', block });
  assert.equal(digest.mock.callCount(), 2);
  assert.deepEqual(calls.map(({ id }) => id), Array.from({ length: 14 }, (_, index) => index + 1));
  assert.deepEqual(calls.slice(8, 12).map(({ params }) => params[0].data),
    [reverseData, reverseData, forwardData, forwardData]);
  assert.deepEqual(calls.slice(6, 12).map(({ params }) => params[1]),
    Array.from({ length: 6 }, () => ({ blockHash: block.hash, requireCanonical: true })));
  assert.deepEqual(calls.slice(12).map(({ method, params }) => [method, params[0]]),
    [['eth_getBlockByNumber', block.number], ['eth_getBlockByNumber', block.number]]);
});

test('fails closed on a runtime mismatch before sending the queried address', async (context) => {
  context.mock.method(Date, 'now', () => now * 1000);
  const { calls } = mockLookup(context, { runtime: [fixtureRuntime, '0x6080ac'] });
  mockDigest(context);
  await rejects(resolveVerifiedReverse(account), 'runtime-mismatch');
  assert.equal(calls.length, 8);
  assert.equal(calls.some(({ method }) => method === 'eth_call'), false);
});

test('rejects reverse disagreement, malformed results and unavailable providers without forwarding a label', async (context) => {
  context.mock.method(Date, 'now', () => now * 1000);
  for (const [reverse, reason] of [
    [[primary, nameResult('b.gl1')], 'reverse-disagreement'],
    [[empty, primary], 'reverse-disagreement'],
    [[primary, empty], 'reverse-disagreement'],
    [[primary, '0x'], 'invalid-reverse-result'],
    [[primary, nameResult('a.eth')], 'invalid-reverse-result'],
    [[primary, nameResult([0xc0, 0xaf])], 'invalid-reverse-result'],
    [[primary, primary.slice(0, -1) + '1'], 'invalid-reverse-result'],
    [[primary, (id) => rpcResult(id + 1, primary)], 'invalid-envelope'],
    [[primary, undefined], 'fetch-failed'],
  ]) {
    await context.test(reason, async (sub) => {
      const { calls } = mockLookup(sub, { reverse });
      mockDigest(sub);
      await rejects(resolveVerifiedReverse(account), reason);
      assert.equal(calls.length, 10);
      assert.deepEqual(calls.slice(8).map(({ params }) => params[0].data), [reverseData, reverseData]);
    });
  }
});

test('rejects same-block forward proofs with disagreement, wrong addresses or unavailable data', async (context) => {
  context.mock.method(Date, 'now', () => now * 1000);
  for (const [forward, reason] of [
    [[accountResult, otherResult], 'forward-disagreement'],
    [[otherResult, accountResult], 'forward-disagreement'],
    [[accountResult, zeroResult], 'forward-disagreement'],
    [[otherResult, otherResult], 'reverse-forward-mismatch'],
    [[zeroResult, zeroResult], 'reverse-forward-mismatch'],
    [[accountResult, '0x'], 'invalid-resolve-result'],
    [[accountResult, undefined], 'fetch-failed'],
  ]) {
    await context.test(reason, async (sub) => {
      const { fetch } = mockLookup(sub, { forward });
      mockDigest(sub);
      await rejects(resolveVerifiedReverse(account), reason);
      assert.equal(fetch.mock.callCount(), 12);
    });
  }
});

test('rechecks both named and empty results and skips forward reads for verified absence', async (context) => {
  context.mock.method(Date, 'now', () => now * 1000);
  const changed = { ...block, hash: hash('3') };
  for (const [reverse, recheck, reason, requests] of [
    [[empty, empty], [block, block], null, 12],
    [[empty, empty], [block, changed], 'canonical-block-changed', 12],
    [[empty, empty], [block, undefined], 'fetch-failed', 12],
    [[primary, primary], [changed, changed], 'canonical-block-changed', 14],
    [[primary, primary], [block, undefined], 'fetch-failed', 14],
  ]) {
    await context.test(reason ?? 'verified absence', async (sub) => {
      const { calls } = mockLookup(sub, { reverse, recheck });
      mockDigest(sub);
      const pending = resolveVerifiedReverse(account);
      if (reason) await rejects(pending, reason);
      else assert.deepEqual(await pending, { name: null, block });
      assert.equal(calls.length, requests);
      assert.equal(calls.filter(({ method }) => method === 'eth_call').length, requests - 10);
      assert.ok(calls.slice(-2).every(({ method }) => method === 'eth_getBlockByNumber'));
    });
  }
});

test('rejects stale evidence before the forward proof or during the final recheck', async (context) => {
  for (const duringRecheck of [false, true]) {
    await context.test(duringRecheck ? 'during recheck' : 'before proof', async (sub) => {
      let clock = now * 1000;
      sub.mock.method(Date, 'now', () => clock);
      const old = { ...block, timestamp: quantity(now - 60) };
      const staleResponse = (id, value) => {
        clock += 1_000;
        return rpcResult(id, value);
      };
      const { fetch } = mockLookup(sub, {
        heads: [old, old], selected: [old, old],
        reverse: duringRecheck ? [primary, primary] : [primary, (id) => staleResponse(id, primary)],
        recheck: duringRecheck ? [old, (id) => staleResponse(id, old)] : [old, old],
      });
      mockDigest(sub);
      await rejects(resolveVerifiedReverse(account), 'stale-block');
      assert.equal(fetch.mock.callCount(), duringRecheck ? 14 : 10);
    });
  }
});

test('suppresses late reverse, forward-proof and recheck responses under the same budget', async (context) => {
  for (const [stage, requests] of [['reverse', 10], ['forward', 12], ['recheck', 14]]) {
    await context.test(stage, async (sub) => {
      let clock = now * 1000;
      sub.mock.method(Date, 'now', () => clock);
      const entered = Promise.withResolvers();
      const release = Promise.withResolvers();
      const delay = (value) => (id, signal) => {
        entered.resolve(signal);
        return release.promise.then(() => rpcResult(id, value));
      };
      const { fetch } = mockLookup(sub, {
        reverse: stage === 'reverse' ? [primary, delay(primary)] : undefined,
        forward: stage === 'forward' ? [accountResult, delay(accountResult)] : undefined,
        recheck: stage === 'recheck' ? [block, delay(block)] : undefined,
      });
      mockDigest(sub);
      const pending = resolveVerifiedReverse(account);
      const signal = await entered.promise;
      clock += 5_000;
      release.resolve();
      await assert.rejects(pending, DeadlineExceeded);
      assert.equal(signal.aborted, true);
      assert.equal(fetch.mock.callCount(), requests);
    });
  }
});
