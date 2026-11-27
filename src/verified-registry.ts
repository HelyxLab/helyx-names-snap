import { selectCommonBlock } from './common-block.ts';
import { DeadlineExceeded, runWithinBudget } from './execution-budget.ts';
import { decodeResolveResult, decodeReverseResolveResult } from './registry-abi.ts';
import { registryAddress, verifyRegistryRuntime } from './registry-runtime.ts';
import { createRpcClient, rpcEndpoints } from './rpc.ts';

const deadlineMs = 5_000;

type VerifiedRegistry = {
  forward(data: string): Promise<string | null>;
  reverse(data: string): Promise<string | null>;
};

export async function withVerifiedRegistry<Input>(
  maxRequests: number,
  prepare: () => Input,
  lookup: (input: Input, registry: VerifiedRegistry) => Promise<string | null>,
) {
  const outcome = await runWithinBudget(deadlineMs, async (budget) => {
    const input = prepare();
    const rpc = createRpcClient(budget, maxRequests);
    const selected = await selectCommonBlock(rpc, budget);
    await Promise.all(rpcEndpoints.map(async (endpoint) => {
      const code = await rpc.request(endpoint, 'eth_getCode', [registryAddress, selected.blockRef]);
      budget.assertActive();
      await verifyRegistryRuntime(code);
    }));

    async function readAgreed(
      data: string,
      decode: (result: unknown) => string | null,
      disagreement: string,
    ) {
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
