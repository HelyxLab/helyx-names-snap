import { encodeResolveCall } from './registry-abi.ts';
import type { RpcBlockHeader } from './rpc.ts';
import { withVerifiedRegistry } from './verified-registry.ts';

const maxRequests = 12;

/**
 * Returns a verified and rechecked forward lookup.
 * @param name - The candidate .gl1 name.
 * @returns The observation; a null address means unanimous absence.
 */
export async function resolveVerifiedForward(
  name: unknown,
): Promise<{ address: string | null; block: Readonly<RpcBlockHeader> }> {
  const { value, block } = await withVerifiedRegistry(
    maxRequests,
    () => encodeResolveCall(name),
    (data, registry) => registry.forward(data),
  );
  return { address: value, block };
}
