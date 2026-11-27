import assert from 'node:assert/strict';

const urls = ['https://evm.genesisl1.firsttensor.com', 'https://evm.vicky.gl1infra.online'];
const registry = '0x37fC8a647Ef9b366ee9c9181Ca739439c9d292DF';
const fingerprint = '627881a492bcfc5fbdaa06451ddd4850d1a0901dc39d19222ca9e3527c628f4d';
export const digestBuffer = Uint8Array.from(Buffer.from(fingerprint, 'hex')).buffer;
export const fixtureRuntime = '0x6080ab';
export const now = 1_790_000_000;
export const quantity = (value) => '0x' + value.toString(16);
export const hash = (nibble) => '0x' + nibble.repeat(64);
export const block = { number: '0x64', hash: hash('1'), parentHash: hash('2'), timestamp: quantity(now) };
const blockRef = { blockHash: block.hash, requireCanonical: true };

export function mockDigest(context, override) {
  const actualDigest = crypto.subtle.digest.bind(crypto.subtle);
  return context.mock.method(crypto.subtle, 'digest', async (algorithm, bytes) => {
    assert.equal(algorithm, 'SHA-256');
    if (Buffer.from(bytes).toString('hex') === fixtureRuntime.slice(2)) {
      return override ? override() : digestBuffer.slice(0);
    }
    return actualDigest(algorithm, bytes);
  });
}

export function mockRegistry(context, overrides, reads) {
  const selected = overrides.selected?.[0] ?? block;
  const plan = [
    ['eth_chainId', [], overrides.chain ?? ['0x1d', '0x1d']],
    ['eth_getBlockByNumber', ['latest', false], overrides.heads ?? [block, block]],
    ['eth_getBlockByNumber', [block.number, false], overrides.selected ?? [block, block]],
    ['eth_getCode', [registry, { ...blockRef, blockHash: selected.hash }],
      overrides.runtime ?? [fixtureRuntime, fixtureRuntime]],
    ...reads.map(([data, results]) => ['eth_call', [{ to: registry, data }, { ...blockRef, blockHash: selected.hash }], results]),
    ['eth_getBlockByNumber', [block.number, false], overrides.recheck ?? [block, block]],
  ];
  const progress = [0, 0];
  const calls = [];
  const fetch = context.mock.method(globalThis, 'fetch', async (url, options) => {
    const endpoint = urls.indexOf(url);
    assert.ok(endpoint >= 0);
    assert.equal(options.redirect, 'error');
    assert.equal(options.credentials, 'omit');
    const { id, method, params } = JSON.parse(options.body);
    calls.push({ endpoint, id, method, params });
    const [expectedMethod, expectedParams, values] = plan[progress[endpoint]++];
    assert.equal(method, expectedMethod);
    assert.deepEqual(params, expectedParams);
    const value = values[endpoint];
    if (value === undefined) throw new Error('private-provider-message');
    if (typeof value === 'function') return value(id, options.signal);
    return Response.json({ jsonrpc: '2.0', id, result: value });
  });
  return { fetch, calls };
}

export function rejects(promise, message) {
  return assert.rejects(promise, (error) => error.message === message && error.cause === undefined);
}
