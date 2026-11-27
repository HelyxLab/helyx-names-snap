import { runCleanup } from './execution-budget.ts';
import type { ExecutionBudget } from './execution-budget.ts';

const endpoints = {
  firsttensor: 'https://evm.genesisl1.firsttensor.com',
  vicky: 'https://evm.vicky.gl1infra.online',
} as const;

export type RpcEndpoint = keyof typeof endpoints;
export const rpcEndpoints = Object.freeze(['firsttensor', 'vicky'] as const);

type CanonicalBlock = { blockHash: string; requireCanonical: true };
type Call = { to: string; data: string };

type RpcParams = {
  eth_chainId: [];
  eth_getBlockByNumber: [string, false];
  eth_getCode: [string, CanonicalBlock];
  eth_call: [Call, CanonicalBlock];
};

type RpcMethod = keyof RpcParams;

type RpcErrorCode = 'invalid-request' | 'request-limit' | 'fetch-failed' | 'http-failed'
  | 'stream-unavailable' | 'body-limit' | 'body-or-json-failed' | 'invalid-envelope'
  | 'rpc-rejected' | 'invalid-result';

export class RpcFailure extends Error {
  constructor(readonly code: RpcErrorCode) {
    super(code);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function matches(value: unknown, pattern: RegExp): value is string {
  return typeof value === 'string' && pattern.test(value);
}

const quantity = /^0x(?:0|[1-9a-f][0-9a-f]*)$/u;
const hash = /^0x[0-9a-fA-F]{64}$/u;
const address = /^0x[0-9a-fA-F]{40}$/u;
const bytes = /^0x(?:[0-9a-fA-F]{2})*$/u;

function fields(value: Record<string, unknown>, ...keys: string[]) {
  return Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key));
}

function isCanonicalBlock(value: unknown): value is CanonicalBlock {
  return isRecord(value) && fields(value, 'blockHash', 'requireCanonical')
    && matches(value.blockHash, hash) && value.requireCanonical === true;
}

function validParams(method: RpcMethod, params: unknown) {
  if (!Array.isArray(params)) return false;
  if (method === 'eth_chainId') return params.length === 0;
  if (params.length !== 2) return false;
  const [input, block] = params;
  if (method === 'eth_getBlockByNumber') return (input === 'latest' || matches(input, quantity)) && block === false;
  if (!isCanonicalBlock(block)) return false;
  if (method === 'eth_getCode') return matches(input, address);
  return isRecord(input) && fields(input, 'to', 'data') && matches(input.to, address) && matches(input.data, bytes);
}

function parseBytes(value: unknown) {
  if (!matches(value, bytes)) throw new RpcFailure('invalid-result');
  return value;
}

const methods = {
  eth_chainId: {
    maxBytes: 2_048,
    parse(value: unknown) {
      if (!matches(value, quantity)) throw new RpcFailure('invalid-result');
      return value;
    },
  },
  eth_getBlockByNumber: {
    maxBytes: 65_536,
    parse(value: unknown) {
      if (!isRecord(value) || !matches(value.number, quantity) || !matches(value.timestamp, quantity)
        || !matches(value.hash, hash) || !matches(value.parentHash, hash)) {
        throw new RpcFailure('invalid-result');
      }
      return { number: value.number, hash: value.hash.toLowerCase(),
        parentHash: value.parentHash.toLowerCase(), timestamp: value.timestamp };
    },
  },
  eth_getCode: { maxBytes: 65_536, parse: parseBytes },
  eth_call: { maxBytes: 2_048, parse: parseBytes },
};

type RpcResult<M extends RpcMethod> = ReturnType<(typeof methods)[M]['parse']>;
export type RpcBlockHeader = RpcResult<'eth_getBlockByNumber'>;
export type RpcClient = ReturnType<typeof createRpcClient>;
type Cancelable = { cancel(): Promise<void> };

function discardBody(body: Cancelable | null) {
  if (body) runCleanup(() => body.cancel());
}

async function readBody(response: Response, cap: number, budget: ExecutionBudget) {
  if (typeof response.body?.getReader !== 'function') {
    discardBody(response.body);
    throw new RpcFailure('stream-unavailable');
  }

  const reader = response.body.getReader();
  const cancel = () => reader.cancel();
  const unregister = budget.onClose(cancel);
  let offset = 0;
  const buffer = new Uint8Array(cap);
  try {
    for (;;) {
      budget.assertActive();
      const { done, value } = await reader.read();
      budget.assertActive();
      if (done) break;
      if (!(value instanceof Uint8Array)) throw new RpcFailure('body-or-json-failed');
      if (value.byteLength > cap - offset) throw new RpcFailure('body-limit');
      buffer.set(value, offset);
      offset += value.byteLength;
    }
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, offset));
  } finally {
    if (unregister()) runCleanup(cancel);
  }
}

function parseEnvelope(payload: unknown, id: number) {
  if (!isRecord(payload) || payload.jsonrpc !== '2.0' || payload.id !== id) {
    throw new RpcFailure('invalid-envelope');
  }
  if (fields(payload, 'jsonrpc', 'id', 'result')) return payload.result;
  if (fields(payload, 'jsonrpc', 'id', 'error') && isRecord(payload.error)
    && Number.isSafeInteger(payload.error.code) && typeof payload.error.message === 'string'
    && (fields(payload.error, 'code', 'message') || fields(payload.error, 'code', 'message', 'data'))) {
    throw new RpcFailure('rpc-rejected');
  }
  throw new RpcFailure('invalid-envelope');
}

async function send(endpoint: RpcEndpoint, method: RpcMethod, params: unknown[], id: number, signal?: AbortSignal) {
  const options: RequestInit = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'omit',
    redirect: 'error',
    body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
  };
  if (signal) options.signal = signal;
  return fetch(endpoints[endpoint], options);
}


export function createRpcClient(budget: ExecutionBudget, maxRequests: number) {
  if (!Number.isSafeInteger(maxRequests) || maxRequests < 1) throw new RangeError('invalid-request-limit');
  let requests = 0;

  function nextId() {
    budget.assertActive();
    if (requests >= maxRequests) throw new RpcFailure('request-limit');
    requests += 1;
    return requests;
  }

  async function request<M extends RpcMethod>(
    endpoint: RpcEndpoint,
    method: M,
    params: RpcParams[M],
  ): Promise<RpcResult<M>> {
    if (!Object.hasOwn(endpoints, endpoint) || !Object.hasOwn(methods, method) || !validParams(method, params)) {
      throw new RpcFailure('invalid-request');
    }
    const id = nextId();
    let response: Response;
    try {
      response = await send(endpoint, method, params, id, budget.signal);
    } catch {
      budget.assertActive();
      throw new RpcFailure('fetch-failed');
    }
    if (!budget.isActive() || !response.ok || response.redirected) {
      discardBody(response.body);
      budget.assertActive();
      throw new RpcFailure('http-failed');
    }

    let payload: unknown;
    try {
      payload = JSON.parse(await readBody(response, methods[method].maxBytes, budget));
    } catch (error) {
      budget.assertActive();
      if (error instanceof RpcFailure) throw error;
      throw new RpcFailure('body-or-json-failed');
    }

    budget.assertActive();
    const result = methods[method].parse(parseEnvelope(payload, id)) as RpcResult<M>;
    budget.assertActive();
    return result;
  }

  return { request };
}

export async function probeRpcAbort(budget: ExecutionBudget) {
  if (typeof AbortController !== 'function') return 'unsupported';
  budget.assertActive();
  const controller = new AbortController();
  const reason = new Error('Helyx diagnostic cancellation');
  // Flask's fetch wrapper subscribes to future abort events as the request starts.
  const pending = send('firsttensor', 'eth_chainId', [], 0, controller.signal);
  controller.abort(reason);
  let response: Response;
  try {
    response = await pending;
  } catch (error) {
    budget.assertActive();
    if (error === reason) return 'reason-matched';
    return isRecord(error) && error.name === 'AbortError' ? 'abort-error' : 'other-rejection';
  }
  discardBody(response.body);
  budget.assertActive();
  return 'fulfilled';
}
