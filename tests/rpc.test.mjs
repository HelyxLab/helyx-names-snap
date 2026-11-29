import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { test } from 'node:test';
import { DeadlineExceeded, runWithinBudget } from '../dist/test/src/execution-budget.js';
import { createRpcClient, RpcFailure } from '../dist/test/src/rpc.js';

const privateValue = 'private-provider-response';
const blockHash = '0x' + 'a'.repeat(64);
const registry = '0x37fC8a647Ef9b366ee9c9181Ca739439c9d292DF';
const canonicalBlock = { blockHash, requireCanonical: true };

function responseId(options) {
  return JSON.parse(options.body).id;
}

function rpcSuccess(id, result) {
  return Response.json({ jsonrpc: '2.0', id, result });
}

function assertRpcFailure(promise, code) {
  return assert.rejects(promise, (error) => {
    assert.ok(error instanceof RpcFailure);
    assert.equal(error.code, code);
    assert.equal(error.message, code);
    assert.equal(error.cause, undefined);
    return true;
  });
}

test('rejects malformed JSON, UTF-8, envelopes, errors and method results', async (context) => {
  let reply;
  context.mock.method(globalThis, 'fetch', async (_url, options) => reply(responseId(options)));
  const ok = (id, result) => ({ jsonrpc: '2.0', id, result });
  const failed = (id, error) => ({ jsonrpc: '2.0', id, error });
  const cases = [
    ['body-or-json-failed', () => new Response('{')],
    ['body-or-json-failed', () => new Response(new Uint8Array([0xc0, 0xaf]))],
    ['stream-unavailable', () => new Response(null)],
    ['invalid-envelope', () => Response.json(null)],
    ['invalid-envelope', (id) => Response.json([ok(id, '0x1d')])],
    ['invalid-envelope', (id) => Response.json({ ...ok(id, '0x1d'), jsonrpc: '1.0' })],
    ['invalid-envelope', (id) => rpcSuccess(String(id), '0x1d')],
    ['invalid-envelope', (id) => rpcSuccess(id + 1, '0x1d')],
    ['invalid-envelope', (id) => Response.json({ jsonrpc: '2.0', id })],
    ['invalid-envelope', (id) => Response.json({ ...ok(id, '0x1d'), error: null })],
    ['invalid-envelope', (id) => Response.json({ ...ok(id, '0x1d'), extra: privateValue })],
    ['invalid-envelope', (id) => Response.json(failed(id, { code: 1.5, message: privateValue }))],
    ['invalid-envelope', (id) => Response.json(failed(id, { code: -32000 }))],
    ['rpc-rejected', (id) => Response.json(failed(id, { code: -32000, message: privateValue, data: privateValue }))],
    ['invalid-result', (id) => rpcSuccess(id, null)],
    ['invalid-result', (id) => rpcSuccess(id, '0x01d')],
    ['invalid-result', (id) => rpcSuccess(id, '0x1d\n')],
    ['invalid-result', (id) => rpcSuccess(id, 29)],
  ];

  const outcome = await runWithinBudget(2_000, async (budget) => {
    const rpc = createRpcClient(budget, cases.length);
    for (const [code, buildResponse] of cases) {
      reply = buildResponse;
      await assertRpcFailure(rpc.request('firsttensor', 'eth_chainId', []), code);
    }
  });
  assert.equal(outcome.deadline, 'completed');
});

test('accepts checked header and byte shapes and rejects missing or malformed fields', async (context) => {
  const header = { number: '0x1', hash: blockHash, parentHash: blockHash, timestamp: '0x2' };
  let result;
  context.mock.method(globalThis, 'fetch', async (_url, options) => rpcSuccess(responseId(options), result));
  const outcome = await runWithinBudget(2_000, async (budget) => {
    const rpc = createRpcClient(budget, 10);
    for (result of [null, { ...header, timestamp: 2 }, { ...header, hash: '0x1' }]) {
      await assertRpcFailure(rpc.request('vicky', 'eth_getBlockByNumber', ['latest', false]), 'invalid-result');
    }
    result = { ...header, hash: '0x' + 'A'.repeat(64), transactions: [] };
    assert.deepEqual(await rpc.request('vicky', 'eth_getBlockByNumber', ['0x1', false]), header);
    for (result of ['0x1', '0xzz', null]) {
      await assertRpcFailure(rpc.request('vicky', 'eth_getCode', [registry, canonicalBlock]), 'invalid-result');
    }
    result = '0x';
    assert.equal(await rpc.request('vicky', 'eth_call', [{ to: registry, data: '0x1234' }, canonicalBlock]), '0x');
  });
  assert.equal(outcome.deadline, 'completed');
});

test('enforces endpoints, methods, canonical pins and a shared request limit without fallback', async (context) => {
  const requests = [];
  const fetch = context.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'error');
    assert.deepEqual(options.headers, { 'Content-Type': 'application/json' });
    assert.equal(options.method, 'POST');
    const id = responseId(options);
    requests.push([url, id]);
    return rpcSuccess(id, '0x1d');
  });

  const outcome = await runWithinBudget(2_000, async (budget) => {
    const rpc = createRpcClient(budget, 2);
    for (const [endpoint, method, params] of [
      ['https://example.invalid', 'eth_chainId', []],
      ['__proto__', 'eth_chainId', []],
      ['firsttensor', 'toString', []],
      ['firsttensor', 'eth_sendRawTransaction', []],
      ['firsttensor', 'eth_chainId', [registry]],
      ['firsttensor', 'eth_getBlockByNumber', ['latest', true]],
      ['vicky', 'eth_getCode', [registry, 'latest']],
      ['vicky', 'eth_getCode', [registry, { ...canonicalBlock, requireCanonical: false }]],
      ['vicky', 'eth_call', [{ to: registry, data: '0x12', from: registry }, canonicalBlock]],
    ]) {
      await assertRpcFailure(rpc.request(endpoint, method, params), 'invalid-request');
    }
    assert.equal(fetch.mock.callCount(), 0);
    const values = await Promise.all([
      rpc.request('firsttensor', 'eth_chainId', []),
      rpc.request('vicky', 'eth_chainId', []),
    ]);
    await assertRpcFailure(rpc.request('firsttensor', 'eth_chainId', []), 'request-limit');
    return values;
  });
  assert.equal(outcome.deadline, 'completed');
  assert.deepEqual(outcome.value, ['0x1d', '0x1d']);
  assert.deepEqual(requests, [
    ['https://evm.genesisl1.firsttensor.com', 1],
    ['https://evm.vicky.gl1infra.online', 2],
  ]);
});

test('rejects redirects, HTTP failures and fetch errors without reading any body', async (context) => {
  const responses = [
    { ok: false, status: 302, redirected: false },
    { ok: true, status: 200, redirected: true },
    { ok: false, status: 429, redirected: false },
  ];
  let canceled = 0;
  const fetch = context.mock.method(globalThis, 'fetch', async () => {
    const response = responses.shift();
    if (!response) throw new Error(privateValue);
    return {
      ...response,
      body: {
        getReader: () => assert.fail('Unexpected body read'),
        async cancel() { canceled++; },
      },
    };
  });
  const outcome = await runWithinBudget(2_000, async (budget) => {
    const rpc = createRpcClient(budget, 4);
    for (const code of ['http-failed', 'http-failed', 'http-failed', 'fetch-failed']) {
      await assertRpcFailure(rpc.request('firsttensor', 'eth_chainId', []), code);
    }
  });
  assert.equal(outcome.deadline, 'completed');
  assert.equal(fetch.mock.callCount(), 4);
  assert.equal(canceled, 3);
});

test('bounds actual streamed bytes with absent or inaccurate length headers', async (context) => {
  let response;
  context.mock.method(globalThis, 'fetch', async () => response);
  const outcome = await runWithinBudget(2_000, async (budget) => {
    const rpc = createRpcClient(budget, 3);
    let canceled = 0;
    for (const headers of [{}, { 'Content-Length': '1', 'Content-Encoding': 'gzip' }]) {
      response = new Response(new ReadableStream({
        pull(controller) { controller.enqueue(new Uint8Array(1025)); },
        cancel() { canceled++; },
      }), { headers });
      await assertRpcFailure(rpc.request('firsttensor', 'eth_chainId', []), 'body-limit');
    }
    assert.equal(canceled, 2);

    const exact = JSON.stringify({ jsonrpc: '2.0', id: 3, result: '0x1d' }).padEnd(2048);
    response = new Response(exact);
    assert.equal(await rpc.request('vicky', 'eth_chainId', []), '0x1d');
  });
  assert.equal(outcome.deadline, 'completed');
});

test('a stalled fetch cannot publish success, read a late body or start a follow-up', async (context) => {
  let release;
  let signal;
  let bodyCanceled = false;
  let late;
  const fetch = context.mock.method(globalThis, 'fetch', (_url, options) => {
    signal = options.signal;
    return new Promise((resolve) => { release = resolve; });
  });

  const outcome = await runWithinBudget(25, (budget) => {
    const rpc = createRpcClient(budget, 2);
    late = rpc.request('firsttensor', 'eth_chainId', []).then(() => rpc.request('vicky', 'eth_chainId', []));
    return late;
  });
  assert.equal(outcome.deadline, 'expired');
  assert.equal(Object.hasOwn(outcome, 'value'), false);
  assert.equal(signal.aborted, true);
  release({
    ok: true,
    body: {
      getReader: () => assert.fail('Unexpected body read'),
      async cancel() { bodyCanceled = true; },
    },
  });
  await assert.rejects(late, DeadlineExceeded);
  assert.equal(bodyCanceled, true);
  assert.equal(fetch.mock.callCount(), 1);
});

test('an expired wall-clock budget discards a value even before its timeout callback runs', async (context) => {
  let now = 1_000;
  context.mock.method(Date, 'now', () => now);
  const outcome = await runWithinBudget(20, async () => {
    now += 20;
    return privateValue;
  });
  assert.deepEqual(outcome, { deadline: 'expired', elapsedMs: 20 });
});

test('completion checks and reports the same clock sample at the deadline boundary', async (context) => {
  const samples = [1_000, 1_019, 1_020];
  context.mock.method(Date, 'now', () => samples.shift());
  const outcome = await runWithinBudget(20, async () => privateValue);
  assert.deepEqual(outcome, { deadline: 'completed', elapsedMs: 19, value: privateValue });
});

test('overlapping budgets cancel and count requests independently', async (context) => {
  let activeSignal;
  const fetch = context.mock.method(globalThis, 'fetch', (url, options) => {
    if (url.includes('firsttensor')) return new Promise(() => {});
    activeSignal = options.signal;
    return Promise.resolve(rpcSuccess(responseId(options), '0x1d'));
  });

  const stalled = runWithinBudget(25, (budget) => createRpcClient(budget, 1).request('firsttensor', 'eth_chainId', []));
  const result = runWithinBudget(2_000, async (budget) => {
    const rpc = createRpcClient(budget, 1);
    const value = await rpc.request('vicky', 'eth_chainId', []);
    await stalled;
    assert.equal(activeSignal.aborted, false);
    return value;
  });

  assert.equal((await stalled).deadline, 'expired');
  const completed = await result;
  assert.equal(completed.deadline, 'completed');
  assert.equal(completed.value, '0x1d');
  assert.equal(activeSignal.aborted, true);
  assert.equal(fetch.mock.callCount(), 2);
  await setImmediate();
});
