import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { test } from 'node:test';
import { onNameLookup } from '../dist/test/src/index.js';
import { block, fixtureRuntime, hash, mockDigest, mockRegistry, now, quantity } from './fixtures/verified-registry.mjs';

const chainId = 'eip155:29';
const domain = 'a.gl1';
const account = '0x' + 'aB'.repeat(20);
const forwardRequest = { chainId, domain };
const reverseRequest = { chainId, address: account };
const zero = '0x' + '0'.repeat(64);
const recipient = '0x' + '0'.repeat(24) + account.slice(2);
const otherRecipient = '0x' + '0'.repeat(24) + 'cd'.repeat(20);
const offset = '20'.padStart(64, '0');
const primary = '0x' + offset + '5'.padStart(64, '0') + '612e676c31'.padEnd(64, '0');
const empty = '0x' + offset + '0'.repeat(64);
const forwardData = '0x461a4478' + offset + '1'.padStart(64, '0') + '61'.padEnd(64, '0');
const reverseData = '0x9af8b7aa' + '0'.repeat(24) + account.slice(2).toLowerCase();

function mockHandler(context, direction, options = {}) {
  const forward = options.forward ?? [recipient, recipient.toLowerCase()];
  const reverse = options.reverse ?? [primary, primary];
  const reads = direction === 'forward' ? [[forwardData, forward]] : [[reverseData, reverse]];
  if (direction === 'reverse' && !reverse.every((value) => value === empty)) reads.push([forwardData, forward]);
  mockDigest(context);
  return mockRegistry(context, options, reads);
}

function monitorConsole(context) {
  const methods = ['log', 'info', 'debug', 'warn', 'error'];
  const spies = methods.map((method) => context.mock.method(console, method, () => {}));
  return () => assert.ok(spies.every((spy) => spy.mock.callCount() === 0), 'No Snap lookup logs expected');
}

test('returns the exact SDK forward and reverse shapes without compatibility probe calls', async (context) => {
  context.mock.method(Date, 'now', () => now * 1000);
  const cases = [
    ['forward', forwardRequest, { resolvedAddresses: [
      { resolvedAddress: account.toLowerCase(), protocol: 'Helyx Names', domainName: domain },
    ] }, 12, [forwardData, forwardData]],
    ['reverse', reverseRequest, { resolvedDomains: [
      { resolvedDomain: domain, protocol: 'Helyx Names' },
    ] }, 14, [reverseData, reverseData, forwardData, forwardData]],
  ];

  for (const [direction, request, expectedResponse, count, calldata] of cases) {
    await context.test(direction, async (sub) => {
      const assertNoLogs = monitorConsole(sub);
      const { calls } = mockHandler(sub, direction);
      assert.deepEqual(await onNameLookup(request), expectedResponse);
      assert.deepEqual(calls.map(({ id }) => id), Array.from({ length: count }, (_, index) => index + 1));
      assert.deepEqual(calls.filter(({ method }) => method === 'eth_call').map(({ params }) => params[0].data), calldata);
      assert.ok(calls.slice(-2).every(({ method, params }) =>
        method === 'eth_getBlockByNumber' && params[0] === block.number));
      assertNoLogs();
    });
  }
});

test('rejects invalid request shapes, namespaces and chains before network access', async (context) => {
  const assertNoLogs = monitorConsole(context);
  const fetch = context.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected fetch'));
  const invalids = [
    null, undefined, false, 29, domain, [],
    { domain }, { chainId }, { chainId, domain, address: account },
    { chainId, domain, address: null }, { chainId, domain: null, address: account },
    { chainId, domain: [] }, { chainId, address: 29 },
    Object.create(forwardRequest), Object.assign(Object.create({ address: account }), { chainId }),
    { chainId, get domain() { throw new Error('private-input'); } },
    ...['eip155:1', 'eip155:290', 'eip155:029', 'EIP155:29', '29', 29, 'eip155:29\n', 'solana:29']
      .flatMap((invalidChain) => [{ chainId: invalidChain, domain }, { chainId: invalidChain, address: account }]),
    ...['a', 'a.eth', 'A.gl1', 'a.GL1', 'a.gl1\n', ' a.gl1', 'a-.gl1', '-a.gl1', 'a.b.gl1',
      'x:a.gl1', 'á.gl1', 'a'.repeat(64) + '.gl1'].map((invalidDomain) => ({ chainId, domain: invalidDomain })),
    ...['0x' + '0'.repeat(40), '0x12', account + '\n', '0X' + account.slice(2), '0x' + 'G'.repeat(40)]
      .map((invalidAddress) => ({ chainId, address: invalidAddress })),
  ];

  for (const invalid of invalids) assert.equal(await onNameLookup(invalid), null);
  assert.equal(fetch.mock.callCount(), 0);
  assertNoLogs();
});

test('returns null for both kinds of verified absence after the final recheck', async (context) => {
  context.mock.method(Date, 'now', () => now * 1000);
  for (const [direction, request, options] of [
    ['forward', forwardRequest, { forward: [zero, zero] }],
    ['reverse', reverseRequest, { reverse: [empty, empty] }],
  ]) {
    await context.test(direction, async (sub) => {
      const assertNoLogs = monitorConsole(sub);
      const { calls } = mockHandler(sub, direction, options);
      assert.equal(await onNameLookup(request), null);
      assert.equal(calls.length, 12);
      assert.equal(calls.filter(({ method }) => method === 'eth_call').length, 2);
      assert.ok(calls.slice(-2).every(({ method, params }) =>
        method === 'eth_getBlockByNumber' && params[0] === block.number));
      assertNoLogs();
    });
  }
});

test('returns null on verification failures and suppresses raw errors and lookup data', async (context) => {
  context.mock.method(Date, 'now', () => now * 1000);
  const stale = { ...block, timestamp: quantity(now - 61) };
  const changed = { ...block, hash: hash('3') };
  const rejectWithPrivateData = (id) => Response.json({
    jsonrpc: '2.0', id, error: { code: -32000, message: 'private-provider-content', data: { account, domain } },
  });
  const cases = [
    ['wrong chain', 'forward', { chain: ['0x1d', '0x1'] }, 2],
    ['provider offline', 'reverse', { heads: [block, undefined] }, 4],
    ['stale latest head', 'forward', { heads: [block, stale] }, 4],
    ['runtime mismatch', 'reverse', { runtime: [fixtureRuntime, '0x6080ac'] }, 8],
    ['address disagreement', 'forward', { forward: [recipient, otherRecipient] }, 10],
    ['one-sided zero', 'forward', { forward: [recipient, zero] }, 10],
    ['malformed forward ABI', 'forward', { forward: [recipient, '0x'] }, 10],
    ['malformed reverse ABI', 'reverse', { reverse: [primary, primary.slice(0, -1) + '1'] }, 10],
    ['one-sided empty', 'reverse', { reverse: [primary, empty] }, 10],
    ['rejected reverse RPC', 'reverse', { reverse: [primary, rejectWithPrivateData] }, 10],
    ['reverse proof mismatch', 'reverse', { forward: [otherRecipient, otherRecipient] }, 12],
    ['reorg on final recheck', 'forward', { recheck: [block, changed] }, 12],
    ['failed final recheck', 'reverse', { recheck: [block, undefined] }, 14],
  ];
  for (const [label, direction, options, count] of cases) {
    await context.test(label, async (sub) => {
      const assertNoLogs = monitorConsole(sub);
      const { fetch } = mockHandler(sub, direction, options);
      assert.equal(await onNameLookup(direction === 'forward' ? forwardRequest : reverseRequest), null);
      assert.equal(fetch.mock.callCount(), count);
      assertNoLogs();
    });
  }
});

test('does not cache an address between handler invocations', async (context) => {
  context.mock.method(Date, 'now', () => now * 1000);
  await context.test('initial result', async (sub) => {
    mockHandler(sub, 'forward');
    const result = await onNameLookup(forwardRequest);
    assert.equal(result.resolvedAddresses[0].resolvedAddress, account.toLowerCase());
  });
  await context.test('same name with changed record', async (sub) => {
    const { fetch } = mockHandler(sub, 'forward', { forward: [otherRecipient, otherRecipient] });
    const result = await onNameLookup(forwardRequest);
    assert.equal(result.resolvedAddresses[0].resolvedAddress, '0x' + 'cd'.repeat(20));
    assert.equal(fetch.mock.callCount(), 12);
  });
});

test('returns null on expiry and ignores late reverse or final-recheck responses', async (context) => {
  const realSetTimeout = globalThis.setTimeout;
  for (const [direction, count] of [['reverse', 10], ['forward', 12]]) {
    await context.test(direction, async (sub) => {
      context.mock.method(Date, 'now', () => now * 1000);
      const expectNoLogs = monitorConsole(sub);
      let expire;
      sub.mock.method(globalThis, 'setTimeout', (callback, ms, ...args) => {
        assert.equal(ms, 5_000);
        expire = () => callback(...args);
        return realSetTimeout(callback, ms, ...args);
      });
      const entered = Promise.withResolvers();
      const release = Promise.withResolvers();
      const late = (result) => (id, signal) => {
        entered.resolve(signal);
        return release.promise.then(() => Response.json({ jsonrpc: '2.0', id, result }));
      };
      const { fetch } = mockHandler(sub, direction, direction === 'reverse'
        ? { reverse: [primary, late(primary)] }
        : { recheck: [block, late(block)] });

      const pending = onNameLookup(direction === 'reverse' ? reverseRequest : forwardRequest);
      const signal = await entered.promise;
      expire();
      assert.equal(await pending, null);
      assert.equal(signal.aborted, true);
      release.resolve();
      await setImmediate();
      assert.equal(fetch.mock.callCount(), count);
      expectNoLogs();
    });
  }
});
