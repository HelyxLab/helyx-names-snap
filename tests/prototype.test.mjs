import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { test } from 'node:test';
import { onNameLookup } from '../dist/test/index.js';
import { runCompatibilityProbes } from '../dist/test/probes.js';

const target = 'eip155:29';
const endpoints = [
  'https://evm.genesisl1.firsttensor.com',
  'https://evm.vicky.gl1infra.online',
];
const deploymentHash = '0x8a8b64fc95407b3d42ffdfc48313c06e76677737038f7088062ae8858e6a0eed';
const parentHash = '0x' + 'b'.repeat(64);
const unknownHash = '0x' + 'a'.repeat(64);
const privateDomain = 'synthetic-private-label.gl1';
const privateAddress = '0x' + '1'.repeat(40);
const privateError = 'remote response that must stay out of logs';

function collectLogs(context) {
  const log = context.mock.method(console, 'info', () => {});
  return () => log.mock.calls.map(({ arguments: args }) => args);
}

function rpcResponse(fields) {
  return Response.json({ jsonrpc: '2.0', id: 1, ...fields });
}

function abortReply(signal, reply = () => { throw signal.reason; }) {
  assert.equal(signal.aborted, false);
  return new Promise((resolve) => {
    signal.addEventListener('abort', resolve, { once: true });
  }).then(reply);
}

test('each lookup direction returns null and sends only fixed read-only probes', async (context) => {
  const logs = collectLogs(context);
  const requests = [];
  let abortNext = true;
  context.mock.method(globalThis, 'fetch', async (endpoint, options) => {
    assert.ok(endpoints.includes(endpoint));
    assert.equal(options.method, 'POST');
    assert.equal(options.redirect, 'error');
    assert.equal(options.credentials, 'omit');
    assert.deepEqual(options.headers, { 'Content-Type': 'application/json' });
    const { jsonrpc, id, method, params } = JSON.parse(options.body);
    assert.equal(jsonrpc, '2.0');
    assert.equal(id, 1);
    assert.ok(!options.body.includes(privateDomain));
    assert.ok(!options.body.includes(privateAddress));
    if (abortNext) {
      abortNext = false;
      assert.equal(method, 'eth_chainId');
      assert.equal(endpoint, endpoints[0]);
      return abortReply(options.signal);
    }
    requests.push({ endpoint, method, params });
    switch (method) {
      case 'eth_chainId':
        assert.deepEqual(params, []);
        return rpcResponse({ result: '0x1d' });
      case 'eth_getBlockByNumber':
        assert.deepEqual(params, ['0xd705df', false]);
        return rpcResponse({ result: { number: params[0], hash: deploymentHash, parentHash } });
      case 'eth_getCode':
      case 'eth_call': {
        assert.equal(params[1].requireCanonical, true);
        const { blockHash } = params[1];
        if (blockHash === unknownHash) {
          return rpcResponse({ error: { code: -32000, message: privateError } });
        }
        if (method === 'eth_call') {
          assert.equal(params[0].to, '0x37fC8a647Ef9b366ee9c9181Ca739439c9d292DF');
          assert.equal(params[0].data, '0x9af8b7aa' + '0'.repeat(64));
        }
        if (blockHash === parentHash) return rpcResponse({ result: '0x' });
        assert.equal(blockHash, deploymentHash);
        return rpcResponse({ result: method === 'eth_getCode'
          ? '0x6001' : '0x' + '20'.padStart(64, '0') + '0'.repeat(64) });
      }
      default:
        assert.fail('Unexpected RPC method');
    }
  });

  assert.equal(await onNameLookup({ chainId: target, domain: privateDomain }), null);
  abortNext = true;
  assert.equal(await onNameLookup({ chainId: target, address: privateAddress }), null);
  for (const endpoint of endpoints) {
    const calls = requests.filter((request) => request.endpoint === endpoint);
    assert.equal(calls.length, 16);
    assert.equal(calls.filter((request) => request.method === 'eth_chainId').length, 2);
  }
  assert.deepEqual(logs().filter(([label]) => label.endsWith('dispatch')).map(([, value]) => JSON.parse(value)), [
    { chain: 'target', direction: 'forward', accepted: true },
    { chain: 'target', direction: 'reverse', accepted: true },
  ]);
  const report = JSON.parse(logs().find(([label]) => label.endsWith('probes'))[1]);
  assert.deepEqual(report.sandbox, {
    encoding: 'pass', sha256: 'pass', fetchAbort: 'reason-matched', deadlineFixture: 'pass',
  });
  assert.equal(report.deadline, 'completed');
  for (const { results } of report.endpoints) {
    assert.deepEqual(results, {
      chainId: 'pass', deploymentHeader: 'pass', parentCode: 'pass', unknownCode: 'pass',
      deploymentCall: 'pass', parentCall: 'pass', unknownCall: 'pass', deploymentCode: 'pass', runtimeDigest: 'fail',
    });
  }
  for (const secret of [privateDomain, privateAddress, privateError]) {
    assert.ok(!JSON.stringify(logs()).includes(secret));
  }
});

test('irrelevant or malformed lookups return null without making requests', async (context) => {
  const logs = collectLogs(context);
  const fetch = context.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected fetch'));
  for (const request of [
    null,
    { chainId: 'eip155:1', domain: privateDomain },
    { chainId: target },
    { chainId: target, domain: privateDomain, address: privateAddress },
    { chainId: target, address: '0x' + '0'.repeat(40) },
    { chainId: target, address: privateAddress + '\n' },
    ...['a.gl1\n', 'a.eth', 'A.gl1', '-a.gl1', 'a-.gl1', 'a.b.gl1', 'a', 'á.gl1',
      'z'.repeat(64) + '.gl1'].map((domain) => ({ chainId: target, domain })),
  ]) {
    assert.equal(await onNameLookup(request), null);
  }
  assert.equal(fetch.mock.callCount(), 0);
  assert.ok(logs().every(([, value]) => JSON.parse(value).accepted === false));
});

test('body cap counts streamed bytes and rejects a mismatched RPC envelope', async (context) => {
  const logs = collectLogs(context);
  let canceled = false;
  let first = true;
  context.mock.method(globalThis, 'fetch', async (endpoint, { signal, body }) => {
    if (first) {
      first = false;
      return abortReply(signal);
    }
    assert.equal(JSON.parse(body).method, 'eth_chainId');
    if (endpoint === endpoints[1]) return rpcResponse({ id: 2, result: '0x1d' });
    let reads = 0;
    const stream = new ReadableStream({
      pull(controller) {
        controller.enqueue(new Uint8Array(1200));
        assert.ok(++reads <= 3);
      },
      cancel() { canceled = true; },
    });
    return new Response(stream, { headers: { 'Content-Length': '1' } });
  });
  await runCompatibilityProbes();
  const report = JSON.parse(logs()[0][1]);
  assert.equal(report.endpoints[0].results.status, 'body-limit');
  assert.equal(report.endpoints[1].results.status, 'invalid-envelope');
  assert.equal(canceled, true);
});

test('overall deadline aborts stalled fetch and body reads and suppresses late work', async (context) => {
  const logs = collectLogs(context);
  const signals = [];
  let releaseFetch;
  let releaseBody;
  let canceled = 0;
  let first = true;
  context.mock.method(globalThis, 'fetch', (endpoint, { signal, body }) => {
    if (first) {
      first = false;
      return abortReply(signal);
    }
    assert.equal(JSON.parse(body).method, 'eth_chainId');
    signals.push(signal);
    if (endpoint === endpoints[0]) return new Promise((resolve) => { releaseFetch = resolve; });
    return Promise.resolve({
      ok: true,
      body: { getReader: () => ({
        read: () => new Promise((resolve) => { releaseBody = resolve; }),
        cancel() {
          canceled += 1;
          return new Promise(() => {});
        },
      }) },
    });
  });
  await runCompatibilityProbes(30);
  assert.equal(JSON.parse(logs()[0][1]).deadline, 'expired');
  assert.equal(signals.length, 2);
  assert.ok(signals.every((signal) => signal.aborted));
  assert.equal(canceled, 1);
  releaseFetch(rpcResponse({ result: '0x1d' }));
  releaseBody({ done: true });
  await setImmediate();
  assert.equal(signals.length, 2);
  assert.equal(canceled, 1);
  assert.equal(logs().length, 1);
});

test('in-flight abort distinguishes standard aborts, other errors and fulfilled responses', async (context) => {
  const logs = collectLogs(context);
  const cases = [
    ['abort-error', () => { throw new DOMException(privateError, 'AbortError'); }],
    ['other-rejection', () => { throw new TypeError(privateError); }],
    ['fulfilled', () => rpcResponse({ result: '0x1d' })],
  ];
  let requests = 0;
  context.mock.method(globalThis, 'fetch', (_endpoint, { signal }) => {
    const position = requests++;
    if (position % 3 === 0) return abortReply(signal, cases[position / 3][1]);
    return rpcResponse({ result: '0x1' });
  });

  for (const [index, [expected]] of cases.entries()) {
    await runCompatibilityProbes();
    const { sandbox } = JSON.parse(logs()[index][1]);
    assert.equal(sandbox.fetchAbort, expected);
    assert.equal(sandbox.deadlineFixture, 'pass');
  }
  assert.ok(!JSON.stringify(logs()).includes(privateError));
});

test('the deadline still suppresses late work when AbortController is unavailable', async (context) => {
  const logs = collectLogs(context);
  const controller = Object.getOwnPropertyDescriptor(globalThis, 'AbortController');
  context.after(() => Object.defineProperty(globalThis, 'AbortController', controller));
  const responses = endpoints.map(() => rpcResponse({ result: '0x1d' }));
  let finish;
  const delayed = new Promise((resolve) => { finish = resolve; });
  Object.defineProperty(globalThis, 'AbortController', { value: undefined, configurable: true });
  const fetch = context.mock.method(globalThis, 'fetch', async (endpoint, options) => {
    assert.equal(options.signal, undefined);
    await delayed;
    return responses[endpoints.indexOf(endpoint)];
  });

  await runCompatibilityProbes(30);
  const { sandbox, deadline } = JSON.parse(logs()[0][1]);
  assert.equal(deadline, 'expired');
  assert.equal(sandbox.fetchAbort, 'unsupported');
  finish();
  await setImmediate();
  assert.equal(fetch.mock.callCount(), 2);
  assert.equal(logs().length, 1);
});
