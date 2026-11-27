import { encodeResolveCall } from './registry-abi.ts';
import { withVerifiedRegistry } from './verified-registry.ts';

const maxRequests = 12;

/** Returns a rechecked observation. A null address means both providers reported zero. */
export async function resolveVerifiedForward(name: unknown) {
  const { value, block } = await withVerifiedRegistry(
    maxRequests,
    () => encodeResolveCall(name),
    (data, registry) => registry.forward(data),
  );
  return { address: value, block };
}
