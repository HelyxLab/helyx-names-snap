import { selectCommonBlock } from './common-block.ts';
import { DeadlineExceeded, runWithinBudget } from './execution-budget.ts';
import { decodeResolveResult, decodeReverseResolveResult } from './registry-abi.ts';
import { registryAddress, verifyRegistryRuntime } from './registry-runtime.ts';
import { createRpcClient, rpcEndpoints } from './rpc.ts';
import type { RpcBlockHeader } from './rpc.ts';

const deadlineMs = 5_000;

type VerifiedRegistry = {
  forward(data: string): Promise<string | null>;
  reverse(data: string): Promise<string | null>;
};

/**
 * Executes a registry lookup under shared verification controls.
 * @param maxRequests - The invocation request limit.
 * @param prepare - The input validation and preparation function.
 * @param lookup - The verified lookup operation.
 * @returns The rechecked lookup observation.
 */
export async function withVerifiedRegistry<Input>(
  maxRequests: number,
  prepare: () => Input,
  lookup: (input: Input, registry: VerifiedRegistry) => Promise<string | null>,
): Promise<{ value: string | null; block: Readonly<RpcBlockHeader> }> {
  const outcome = await runWithinBudget(deadlineMs, async (budget) => {
    const input = prepare();
    const rpc = createRpcClient(budget, maxRequests);
    const selected = await selectCommonBlock(rpc, budget);
    await Promise.all(rpcEndpoints.map(async (endpoint) => {
      const code = await rpc.request(endpoint, 'eth_getCode', [registryAddress, selected.blockRef]);
      budget.assertActive();
      await verifyRegistryRuntime(code);
    }));

    /**
     * Requires both providers to agree on a decoded registry result.
     * @param data - ABI-encoded calldata.
     * @param decode - The strict result decoder.
     * @param disagreement - The error code for unequal results.
     * @returns The agreed value.
     */
    async function readAgreed(
      data: string,
      decode: (result: unknown) => string | null,
      disagreement: string,
    ): Promise<string | null> {
      selected.assertCurrent();
      const [first, second] = await Promise.all(rpcEndpoints.map(async (endpoint) => {
        const raw = await rpc.request(endpoint, 'eth_call', [{ to: registryAddress, data }, selected.blockRef]);
        budget.assertActive();
        return decode(raw);
      }));
      if (first !== second) throw new Error(disagreement);
      return first;
    }

    const value = await lookup(input, {
      forward: (data) => readAgreed(data, decodeResolveResult, 'forward-disagreement'),
      reverse: (data) => readAgreed(data, decodeReverseResolveResult, 'reverse-disagreement'),
    });
    await selected.recheck();
    return { value, block: selected.block };
  });

  if (outcome.deadline === 'expired') throw new DeadlineExceeded();
  return outcome.value;
}
