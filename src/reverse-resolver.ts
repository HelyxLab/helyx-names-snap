import { encodeResolveCall, encodeReverseResolveCall, isLookupAddress } from './registry-abi.ts';
import type { RpcBlockHeader } from './rpc.ts';
import { withVerifiedRegistry } from './verified-registry.ts';

const maxRequests = 14;

/**
 * Returns a verified reverse lookup with a same-block forward proof.
 * @param address - The candidate EVM address.
 * @returns The observation; a null name means unanimous absence.
 */
export async function resolveVerifiedReverse(
  address: unknown,
): Promise<{ name: string | null; block: Readonly<RpcBlockHeader> }> {
  const { value, block } = await withVerifiedRegistry(
    maxRequests,
    () => {
      if (!isLookupAddress(address)) throw new TypeError('invalid-reverse-address');
      return { account: address.toLowerCase(), data: encodeReverseResolveCall(address) };
    },
    async ({ account, data }, registry) => {
      const name = await registry.reverse(data);
      if (name === null) return null;

      const forward = await registry.forward(encodeResolveCall(name));
      if (forward !== account) throw new Error('reverse-forward-mismatch');
      return name;
    },
  );
  return { name: value, block };
}
