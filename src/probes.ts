const endpoints = [
  ['firsttensor', 'https://evm.genesisl1.firsttensor.com'],
  ['vicky', 'https://evm.vicky.gl1infra.online'],
] as const;

const registry = '0x37fC8a647Ef9b366ee9c9181Ca739439c9d292DF';
const deploymentHeight = '0xd705df';
const deploymentHash = '0x8a8b64fc95407b3d42ffdfc48313c06e76677737038f7088062ae8858e6a0eed';
const runtimeDigest = '627881a492bcfc5fbdaa06451ddd4850d1a0901dc39d19222ca9e3527c628f4d';
const unknownHash = '0x' + 'a'.repeat(64);
// Fixed reverseResolve(address(0)) fixture. Inputs from MetaMask never enter RPC payloads.
const fixtureCall = { to: registry, data: '0x9af8b7aa' + '0'.repeat(64) };
const emptyAbiString = '0x' + '20'.padStart(64, '0') + '0'.repeat(64);
const overallMs = 5_000;
const rpcBytes = 2_048;
const largeRpcBytes = 65_536;

type Method = 'eth_chainId' | 'eth_getBlockByNumber' | 'eth_getCode' | 'eth_call';
type Check = 'pass' | 'fail' | 'unsupported' | 'pending';
type AbortCheck = 'reason-matched' | 'abort-error' | 'other-rejection' | 'fulfilled' | 'unsupported' | 'pending';
type SandboxReport = {
  encoding: Check;
  sha256: Check;
  fetchAbort: AbortCheck;
  deadlineFixture: Check;
};
type RpcResponse = { result: unknown } | { rejected: true };
type Rpc = (method: Method, params: unknown[], cap?: number) => Promise<RpcResponse>;
type Budget = {
  signal?: AbortSignal;
  isActive: () => boolean;
  assertActive: () => void;
  onClose: (cleanup: () => void) => () => boolean;
};

class ProbeFailure extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function blockReference(blockHash: string) {
  return { blockHash, requireCanonical: true };
}

function abortError(error: unknown) {
  return isRecord(error) && error.name === 'AbortError';
}

function cancelBody(body: { cancel: () => Promise<void> } | null) {
  if (body) void Promise.resolve().then(() => body.cancel()).catch(() => {});
}

async function digest(bytes: Uint8Array<ArrayBuffer>) {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function readBody(response: Response, cap: number, budget: Budget) {
  if (typeof response.body?.getReader !== 'function') {
    throw new ProbeFailure('stream-unavailable');
  }
  const reader = response.body.getReader();
  const cancel = () => cancelBody(reader);
  const unregister = budget.onClose(cancel);
  const bytes = new Uint8Array(cap);
  let size = 0;
  try {
    for (;;) {
      budget.assertActive();
      const { done, value } = await reader.read();
      budget.assertActive();
      if (done) break;
      if (value.byteLength > cap - size) throw new ProbeFailure('body-limit');
      bytes.set(value, size);
      size += value.byteLength;
    }
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, size));
  } finally {
    if (unregister()) cancel();
  }
}

async function fetchRpc(endpoint: string, method: Method, params: unknown[], signal?: AbortSignal) {
  const options: RequestInit = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'omit',
    redirect: 'error',
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  };
  if (signal) options.signal = signal;
  return fetch(endpoint, options);
}

async function readRpc(endpoint: string, method: Method, params: unknown[], cap: number, budget: Budget): Promise<RpcResponse> {
  budget.assertActive();
  let response: Response;
  try {
    response = await fetchRpc(endpoint, method, params, budget.signal);
  } catch {
    throw new ProbeFailure('fetch-failed');
  }
  try {
    budget.assertActive();
    if (!response.ok || response.redirected) throw new ProbeFailure('http-failed');
  } catch (error) {
    cancelBody(response.body);
    throw error;
  }
  let payload: unknown;
  try {
    payload = JSON.parse(await readBody(response, cap, budget));
  } catch (error) {
    if (error instanceof ProbeFailure) throw error;
    throw new ProbeFailure('body-or-json-failed');
  }
  budget.assertActive();
  if (!isRecord(payload) || payload.jsonrpc !== '2.0' || payload.id !== 1) {
    throw new ProbeFailure('invalid-envelope');
  }
  const result = Object.hasOwn(payload, 'result');
  const error = Object.hasOwn(payload, 'error');
  if (result && !error) return { result: payload.result };
  if (!result && error && isRecord(payload.error) && Number.isSafeInteger(payload.error.code)
    && typeof payload.error.message === 'string') return { rejected: true };
  throw new ProbeFailure('invalid-envelope');
}

async function pinnedReads(rpc: Rpc, report: Record<string, string>, budget: Budget) {
  const header = await rpc('eth_getBlockByNumber', [deploymentHeight, false], largeRpcBytes);
  if (!('result' in header) || !isRecord(header.result) || header.result.number !== deploymentHeight
    || header.result.hash !== deploymentHash || typeof header.result.parentHash !== 'string'
    || header.result.parentHash.length !== 66 || !/^0x[0-9a-f]{64}$/u.test(header.result.parentHash)) {
    report.deploymentHeader = 'fail';
    return;
  }
  report.deploymentHeader = 'pass';
  const deployment = blockReference(deploymentHash);
  const parent = blockReference(header.result.parentHash);
  const unknown = blockReference(unknownHash);
  const callCase = async (key: string, ref: ReturnType<typeof blockReference>, expected?: string) => {
    const reply = await rpc('eth_call', [fixtureCall, ref]);
    report[key] = (expected === undefined ? 'rejected' in reply : 'result' in reply && reply.result === expected)
      ? 'pass' : 'fail';
  };

  const code = await rpc('eth_getCode', [registry, deployment], largeRpcBytes);
  const parentCode = await rpc('eth_getCode', [registry, parent], largeRpcBytes);
  const unknownCode = await rpc('eth_getCode', [registry, unknown], largeRpcBytes);
  report.parentCode = 'result' in parentCode && parentCode.result === '0x' ? 'pass' : 'fail';
  report.unknownCode = 'rejected' in unknownCode ? 'pass' : 'fail';
  await callCase('deploymentCall', deployment, emptyAbiString);
  await callCase('parentCall', parent, '0x');
  await callCase('unknownCall', unknown);

  if (!('result' in code) || typeof code.result !== 'string'
    || !/^0x(?:[0-9a-fA-F]{2})+$/u.test(code.result) || code.result.trim() !== code.result) {
    report.deploymentCode = 'fail';
    return;
  }
  report.deploymentCode = 'pass';
  try {
    const bytes = Uint8Array.from(code.result.slice(2).match(/../gu) ?? [], (byte) => Number.parseInt(byte, 16));
    const fingerprint = await digest(bytes);
    if (budget.isActive()) report.runtimeDigest = fingerprint === runtimeDigest ? 'pass' : 'fail';
  } catch {
    if (budget.isActive()) report.runtimeDigest = 'unsupported';
  }
}

async function endpointProbe(endpoint: string, report: Record<string, string>, budget: Budget) {
  const rpc: Rpc = (method, params, cap = rpcBytes) => readRpc(endpoint, method, params, cap, budget);
  try {
    const chainId = await rpc('eth_chainId', []);
    report.chainId = 'result' in chainId && chainId.result === '0x1d' ? 'pass' : 'fail';
    if (report.chainId === 'pass') await pinnedReads(rpc, report, budget);
  } catch (error) {
    if (budget.isActive()) report.status = error instanceof ProbeFailure ? error.message : 'unexpected-failure';
  }
}

async function cryptoProbe(report: SandboxReport, budget: Budget) {
  try {
    const bytes = new TextEncoder().encode('abc');
    report.encoding = new TextDecoder().decode(bytes) === 'abc' && bytes.join(',') === '97,98,99' ? 'pass' : 'fail';
    const fingerprint = await digest(bytes);
    if (budget.isActive()) {
      report.sha256 = fingerprint === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
        ? 'pass' : 'fail';
    }
  } catch {
    if (!budget.isActive()) return;
    if (report.encoding === 'pending') report.encoding = 'unsupported';
    report.sha256 = 'unsupported';
  }
}

async function abortProbe(report: SandboxReport, budget: Budget) {
  if (typeof AbortController !== 'function') {
    report.fetchAbort = 'unsupported';
    return;
  }
  const controller = new AbortController();
  const reason = new Error('Helyx diagnostic cancellation');
  // The upstream fetch wrapper registers a listener as the request starts.
  const request = fetchRpc(endpoints[0][1], 'eth_chainId', [], controller.signal);
  controller.abort(reason);
  try {
    const response = await request;
    cancelBody(response.body);
    if (budget.isActive()) report.fetchAbort = 'fulfilled';
  } catch (error) {
    if (budget.isActive()) {
      report.fetchAbort = error === reason ? 'reason-matched' : abortError(error) ? 'abort-error' : 'other-rejection';
    }
  }
}

async function runWithinBudget(deadlineMs: number, work: (budget: Budget) => Promise<unknown>) {
  const started = Date.now();
  const controller = typeof AbortController === 'function' ? new AbortController() : undefined;
  const cleanups = new Set<() => void>();
  let closed = false;
  const isActive = () => !closed && Date.now() - started < deadlineMs;
  const budget: Budget = {
    signal: controller?.signal,
    isActive,
    assertActive() {
      if (!isActive()) throw new ProbeFailure('deadline');
    },
    onClose(cleanup) {
      cleanups.add(cleanup);
      return () => cleanups.delete(cleanup);
    },
  };

  let expired = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const deadline = new Promise<void>((resolve) => {
      timer = setTimeout(() => {
        expired = true;
        closed = true;
        resolve();
      }, deadlineMs);
    });
    await Promise.race([deadline, work(budget)]);
  } finally {
    closed = true;
    clearTimeout(timer);
    for (const cleanup of cleanups) cleanup();
    cleanups.clear();
    controller?.abort();
  }
  const elapsedMs = Date.now() - started;
  return { deadline: expired || elapsedMs >= deadlineMs ? 'expired' : 'completed', elapsedMs };
}

async function deadlineFixture(report: SandboxReport, invocation: Budget) {
  let release: (() => void) | undefined;
  const delayed = new Promise<void>((resolve) => { release = resolve; });
  let continuation: Promise<void> | undefined;
  const result = await runWithinBudget(25, (budget) => {
    continuation = delayed.then(() => budget.assertActive());
    return continuation;
  });

  // Resolve the simulated stalled operation only after the deadline wins.
  release?.();
  const discarded = await continuation?.then(
    () => false,
    (error: unknown) => error instanceof ProbeFailure && error.message === 'deadline',
  );
  if (invocation.isActive()) {
    report.deadlineFixture = result.deadline === 'expired' && discarded ? 'pass' : 'fail';
  }
}

export async function runCompatibilityProbes(deadlineMs = overallMs) {
  const sandbox: SandboxReport = {
    encoding: 'pending', sha256: 'pending', fetchAbort: 'pending', deadlineFixture: 'pending',
  };
  const reports = endpoints.map(([name]) => ({ name, results: { chainId: 'pending' } as Record<string, string> }));
  const outcome = await runWithinBudget(deadlineMs, (budget) => Promise.all([
    cryptoProbe(sandbox, budget),
    abortProbe(sandbox, budget),
    deadlineFixture(sandbox, budget),
    ...endpoints.map(([, endpoint], i) => endpointProbe(endpoint, reports[i].results, budget)),
  ]));
  console.info('[Helyx Flask] probes', JSON.stringify({
    sandbox, endpoints: reports, ...outcome,
  }));
}
