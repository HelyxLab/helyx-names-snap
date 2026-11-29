import { BlockVerificationFailure, selectCommonBlock } from '../../src/common-block.ts';
import { DeadlineExceeded, runWithinBudget } from '../../src/execution-budget.ts';
import type { ExecutionBudget } from '../../src/execution-budget.ts';
import { registryAddress, RuntimeVerificationFailure, sha256Hex, verifyRegistryRuntime } from '../../src/registry-runtime.ts';
import { createRpcClient, probeRpcAbort, RpcFailure, rpcEndpoints } from '../../src/rpc.ts';
import type { RpcClient, RpcEndpoint } from '../../src/rpc.ts';

const deploymentHeight = '0xd705df';
const deploymentHash = '0x8a8b64fc95407b3d42ffdfc48313c06e76677737038f7088062ae8858e6a0eed';
const unknownHash = '0x' + 'a'.repeat(64);
// Fixed reverseResolve(address(0)) fixture. Inputs from MetaMask never enter RPC payloads.
const fixtureCall = { to: registryAddress, data: '0x9af8b7aa' + '0'.repeat(64) };
const emptyAbiString = '0x' + '20'.padStart(64, '0') + '0'.repeat(64);
const overallMs = 5_000;
const maxRegistryRequests = 24; // The separate abort probe makes one additional request.

type Check = 'pass' | 'fail' | 'unsupported' | 'pending';
type AbortCheck = 'reason-matched' | 'abort-error' | 'other-rejection' | 'fulfilled' | 'unsupported' | 'pending';
type SandboxReport = {
  encoding: Check;
  sha256: Check;
  fetchAbort: AbortCheck;
  deadlineFixture: Check;
};
function blockReference(blockHash: string) {
  return { blockHash, requireCanonical: true } as const;
}

// Only the historical probes intentionally send an unknown block hash.
async function rejectsUnknownBlock(work: Promise<unknown>) {
  try {
    await work;
    return 'fail';
  } catch (error) {
    if (error instanceof RpcFailure && error.code === 'rpc-rejected') return 'pass';
    throw error;
  }
}

async function pinnedReads(
  rpc: RpcClient,
  endpoint: RpcEndpoint,
  report: Record<string, string>,
  budget: ExecutionBudget,
) {
  const header = await rpc.request(endpoint, 'eth_getBlockByNumber', [deploymentHeight, false]);
  if (header.number !== deploymentHeight || header.hash !== deploymentHash) {
    report.deploymentHeader = 'fail';
    return;
  }
  report.deploymentHeader = 'pass';
  const deployment = blockReference(deploymentHash);
  const parent = blockReference(header.parentHash);
  const unknown = blockReference(unknownHash);

  const code = await rpc.request(endpoint, 'eth_getCode', [registryAddress, deployment]);
  const parentCode = await rpc.request(endpoint, 'eth_getCode', [registryAddress, parent]);
  report.parentCode = parentCode === '0x' ? 'pass' : 'fail';
  report.unknownCode = await rejectsUnknownBlock(rpc.request(endpoint, 'eth_getCode', [registryAddress, unknown]));
  const deploymentCall = await rpc.request(endpoint, 'eth_call', [fixtureCall, deployment]);
  report.deploymentCall = deploymentCall === emptyAbiString ? 'pass' : 'fail';
  const parentCall = await rpc.request(endpoint, 'eth_call', [fixtureCall, parent]);
  report.parentCall = parentCall === '0x' ? 'pass' : 'fail';
  report.unknownCall = await rejectsUnknownBlock(rpc.request(endpoint, 'eth_call', [fixtureCall, unknown]));

  report.deploymentCode = code === '0x' ? 'fail' : 'pass';
  if (report.deploymentCode === 'fail') return;
  try {
    await verifyRegistryRuntime(code);
    if (budget.isActive()) report.runtimeDigest = 'pass';
  } catch (error) {
    if (budget.isActive()) {
      report.runtimeDigest = error instanceof RuntimeVerificationFailure && error.code !== 'runtime-digest-failed'
        ? 'fail' : 'unsupported';
    }
  }
}

async function endpointProbe(
  rpc: RpcClient,
  endpoint: RpcEndpoint,
  report: Record<string, string>,
  budget: ExecutionBudget,
) {
  try {
    const chainId = await rpc.request(endpoint, 'eth_chainId', []);
    report.chainId = chainId === '0x1d' ? 'pass' : 'fail';
    if (report.chainId === 'pass') await pinnedReads(rpc, endpoint, report, budget);
  } catch (error) {
    if (budget.isActive()) report.status = error instanceof RpcFailure ? error.code : 'unexpected-failure';
  }
}

async function commonBlockProbe(rpc: RpcClient, budget: ExecutionBudget, report: Record<string, string>) {
  try {
    const selection = await selectCommonBlock(rpc, budget);
    budget.assertActive();
    report.selection = 'pass';
    await selection.recheck();
    if (budget.isActive()) report.recheck = 'pass';
  } catch (error) {
    if (budget.isActive()) {
      report.status = error instanceof BlockVerificationFailure || error instanceof RpcFailure
        ? error.code : 'unexpected-failure';
    }
  }
}

async function cryptoProbe(report: SandboxReport, budget: ExecutionBudget) {
  try {
    const bytes = new TextEncoder().encode('abc');
    report.encoding = new TextDecoder().decode(bytes) === 'abc' && bytes.join(',') === '97,98,99' ? 'pass' : 'fail';
    const fingerprint = await sha256Hex(bytes);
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

async function abortProbe(report: SandboxReport, budget: ExecutionBudget) {
  try {
    const outcome = await probeRpcAbort(budget);
    if (budget.isActive()) report.fetchAbort = outcome;
  } catch (error) {
    if (!(error instanceof DeadlineExceeded)) throw error;
  }
}

async function deadlineFixture(report: SandboxReport, invocation: ExecutionBudget) {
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
    (error: unknown) => error instanceof DeadlineExceeded,
  );
  if (invocation.isActive()) {
    report.deadlineFixture = result.deadline === 'expired' && discarded ? 'pass' : 'fail';
  }
}

export async function runCompatibilityProbes(deadlineMs = overallMs) {
  const sandbox: SandboxReport = {
    encoding: 'pending', sha256: 'pending', fetchAbort: 'pending', deadlineFixture: 'pending',
  };
  const reports = rpcEndpoints.map((name) => ({ name, results: { chainId: 'pending' } as Record<string, string> }));
  const commonBlock = { selection: 'pending', recheck: 'pending' };
  const { deadline, elapsedMs } = await runWithinBudget(deadlineMs, async (budget) => {
    const rpc = createRpcClient(budget, maxRegistryRequests);
    await Promise.all([
      cryptoProbe(sandbox, budget),
      abortProbe(sandbox, budget),
      deadlineFixture(sandbox, budget),
      ...reports.map(({ name, results }) => endpointProbe(rpc, name, results, budget)),
      commonBlockProbe(rpc, budget, commonBlock),
    ]);
  });
  console.info('[Helyx Flask] probes', JSON.stringify({ sandbox, endpoints: reports, commonBlock, deadline, elapsedMs }));
}
