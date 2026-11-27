import { encodeResolveCall, encodeReverseResolveCall, isLookupAddress } from './registry-abi.ts';
import { withVerifiedRegistry } from './verified-registry.ts';

const maxRequests = 14;

/** Returns a rechecked observation. A null name means both providers reported an empty primary name. */
export async function resolveVerifiedReverse(address: unknown) {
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
