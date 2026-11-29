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

/**
 * Checks whether a value is a non-null, non-array object.
 * @param value - The candidate object.
 * @returns Whether the value is a record.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Checks whether a string matches the expected encoding.
 * @param value - The candidate value.
 * @param pattern - The required encoding pattern.
 * @returns Whether the value matches.
 */
function matches(value: unknown, pattern: RegExp): value is string {
  return typeof value === 'string' && pattern.test(value);
}

const quantity = /^0x(?:0|[1-9a-f][0-9a-f]*)$/u;
const hash = /^0x[0-9a-fA-F]{64}$/u;
const address = /^0x[0-9a-fA-F]{40}$/u;
const bytes = /^0x(?:[0-9a-fA-F]{2})*$/u;

/**
 * Requires exactly the specified own properties.
 * @param value - The candidate record.
 * @param keys - The required property names.
 * @returns Whether the property set matches.
 */
function fields(value: Record<string, unknown>, ...keys: string[]): boolean {
  return Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key));
}

/**
 * Validates an EIP-1898 canonical block reference.
 * @param value - The candidate block reference.
 * @returns Whether the reference is valid.
 */
function isCanonicalBlock(value: unknown): value is CanonicalBlock {
  return isRecord(value) && fields(value, 'blockHash', 'requireCanonical')
    && matches(value.blockHash, hash) && value.requireCanonical === true;
}

/**
 * Validates parameters for an allowed read-only RPC method.
 * @param method - The requested RPC method.
 * @param params - The candidate parameters.
 * @returns Whether the parameters are valid.
 */
function validParams(method: RpcMethod, params: unknown): boolean {
  if (!Array.isArray(params)) return false;
  if (method === 'eth_chainId') return params.length === 0;
  if (params.length !== 2) return false;
  const [input, block] = params;
  if (method === 'eth_getBlockByNumber') return (input === 'latest' || matches(input, quantity)) && block === false;
  if (!isCanonicalBlock(block)) return false;
  if (method === 'eth_getCode') return matches(input, address);
  return isRecord(input) && fields(input, 'to', 'data') && matches(input.to, address) && matches(input.data, bytes);
}

/**
 * Validates a hexadecimal byte response.
 * @param value - The RPC result.
 * @returns The validated hexadecimal string.
 */
function parseBytes(value: unknown): string {
  if (!matches(value, bytes)) throw new RpcFailure('invalid-result');
  return value;
}

const methods = {
  eth_chainId: {
    maxBytes: 2_048,
    parse(value: unknown): string {
      if (!matches(value, quantity)) throw new RpcFailure('invalid-result');
      return value;
    },
  },
  eth_getBlockByNumber: {
    maxBytes: 65_536,
    parse(value: unknown): {
      number: string;
      hash: string;
      parentHash: string;
      timestamp: string;
    } {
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

type RpcResult<Method extends RpcMethod> = ReturnType<(typeof methods)[Method]['parse']>;
export type RpcBlockHeader = RpcResult<'eth_getBlockByNumber'>;
export type RpcClient = ReturnType<typeof createRpcClient>;
type Cancelable = { cancel(): Promise<void> };

/**
 * Schedules cancellation of an unused response body.
 * @param body - The response body to discard.
 */
function discardBody(body: Cancelable | null): void {
  if (body) runCleanup(() => body.cancel());
}

/**
 * Reads a bounded response stream under the shared deadline.
 * @param response - The HTTP response.
 * @param cap - Maximum accepted bytes.
 * @param budget - The shared execution budget.
 * @returns The strictly decoded UTF-8 response.
 */
async function readBody(response: Response, cap: number, budget: ExecutionBudget): Promise<string> {
  if (typeof response.body?.getReader !== 'function') {
    discardBody(response.body);
    throw new RpcFailure('stream-unavailable');
  }

  const reader = response.body.getReader();
  const cancel = (): Promise<void> => reader.cancel();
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

/**
 * Validates a JSON-RPC envelope and its request identifier.
 * @param payload - The decoded response.
 * @param id - The expected request identifier.
 * @returns The RPC result.
 */
function parseEnvelope(payload: unknown, id: number): unknown {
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

/**
 * Sends a request to a configured HTTPS endpoint.
 * @param endpoint - The configured RPC provider.
 * @param method - The allowed RPC method.
 * @param params - The request parameters.
 * @param id - The request identifier.
 * @param signal - The optional cancellation signal.
 * @returns The HTTP response.
 */
async function send(endpoint: RpcEndpoint, method: RpcMethod, params: unknown[], id: number, signal?: AbortSignal): Promise<Response> {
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


/**
 * Creates a read-only RPC client with a shared request limit.
 * @param budget - The invocation execution budget.
 * @param maxRequests - Maximum requests per invocation.
 * @returns The bounded RPC client.
 */
export function createRpcClient(
  budget: ExecutionBudget,
  maxRequests: number,
): {
  request: <Method extends RpcMethod>(
    endpoint: RpcEndpoint,
    method: Method,
    params: RpcParams[Method],
  ) => Promise<RpcResult<Method>>;
} {
  if (!Number.isSafeInteger(maxRequests) || maxRequests < 1) throw new RangeError('invalid-request-limit');
  let requests = 0;

  /**
   * Reserves the next request identifier within the budget.
   * @returns The next request identifier.
   */
  function nextId(): number {
    budget.assertActive();
    if (requests >= maxRequests) throw new RpcFailure('request-limit');
    requests += 1;
    return requests;
  }

  /**
   * Executes and validates an allowed RPC request.
   * @param endpoint - The configured RPC provider.
   * @param method - The requested RPC method.
   * @param params - The method parameters.
   * @returns The validated method-specific result.
   */
  async function request<Method extends RpcMethod>(
    endpoint: RpcEndpoint,
    method: Method,
    params: RpcParams[Method],
  ): Promise<RpcResult<Method>> {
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
    const result = methods[method].parse(parseEnvelope(payload, id)) as RpcResult<Method>;
    budget.assertActive();
    return result;
  }

  return { request };
}

/**
 * Checks abort behavior for standalone compatibility diagnostics.
 * @param budget - The diagnostic execution budget.
 * @returns The observed cancellation outcome.
 */
export async function probeRpcAbort(
  budget: ExecutionBudget,
): Promise<
  'unsupported' | 'reason-matched' | 'abort-error' | 'other-rejection' | 'fulfilled'
> {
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
