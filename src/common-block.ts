import type { ExecutionBudget } from './execution-budget.ts';
import { rpcEndpoints } from './rpc.ts';
import type { RpcBlockHeader, RpcClient } from './rpc.ts';

const chainId = '0x1d';
const maxHeadLag = 8n;
const maxAgeSeconds = 60n;
const maxFutureSeconds = 5n;
const zeroHash = '0x' + '0'.repeat(64);

type BlockErrorCode = 'wrong-chain' | 'invalid-header' | 'head-lag' | 'stale-block' | 'future-block'
  | 'unexpected-height' | 'block-disagreement' | 'head-disagreement' | 'canonical-block-changed';

export class BlockVerificationFailure extends Error {
  constructor(readonly code: BlockErrorCode) {
    super(code);
  }
}

/**
 * Checks header quantity bounds and rejects a zero block hash.
 * @param header - The validated RPC header.
 */
function validateHeader(header: RpcBlockHeader): void {
  // The client checks encoding. Limit each quantity to 64 bits before converting it.
  if (header.number.length > 18 || header.timestamp.length > 18 || header.hash === zeroHash) {
    throw new BlockVerificationFailure('invalid-header');
  }
}

/**
 * Rejects stale or excessively future-dated blocks.
 * @param header - The block header.
 * @param now - Current Unix time in seconds.
 */
function assertFresh(header: RpcBlockHeader, now: bigint): void {
  const timestamp = BigInt(header.timestamp);
  if (timestamp < now - maxAgeSeconds) throw new BlockVerificationFailure('stale-block');
  if (timestamp > now + maxFutureSeconds) throw new BlockVerificationFailure('future-block');
}

/**
 * Returns the current wall-clock time.
 * @returns Unix time in seconds.
 */
function wallTimeSeconds(): bigint {
  return BigInt(Math.floor(Date.now() / 1000));
}

/**
 * Compares the relevant fields of two block headers.
 * @param left - The first header.
 * @param right - The second header.
 * @returns Whether the headers agree.
 */
function sameHeader(left: RpcBlockHeader, right: RpcBlockHeader): boolean {
  return left.number === right.number && left.timestamp === right.timestamp
    && left.hash === right.hash && left.parentHash === right.parentHash;
}

/**
 * Selects a fresh block agreed upon by both RPC providers.
 * @param rpc - The bounded RPC client.
 * @param budget - The shared execution budget.
 * @returns The selected block and its canonicality checks.
 */
export async function selectCommonBlock(
  rpc: RpcClient,
  budget: ExecutionBudget,
): Promise<{
  block: Readonly<RpcBlockHeader>;
  blockRef: Readonly<{ blockHash: string; requireCanonical: true }>;
  assertCurrent: () => void;
  recheck(): Promise<void>;
}> {
  const chains = await Promise.all(rpcEndpoints.map((endpoint) => rpc.request(endpoint, 'eth_chainId', [])));
  budget.assertActive();
  if (chains.some((chain) => chain !== chainId)) throw new BlockVerificationFailure('wrong-chain');

  /**
   * Reads and validates headers from both providers.
   * @param tag - The requested block height or latest tag.
   * @returns The validated header pair.
   */
  async function readHeaders(tag: string): Promise<readonly [RpcBlockHeader, RpcBlockHeader]> {
    const [first, second] = await Promise.all(rpcEndpoints.map((endpoint) =>
      rpc.request(endpoint, 'eth_getBlockByNumber', [tag, false]),
    ));
    budget.assertActive();
    const now = wallTimeSeconds();
    for (const header of [first, second]) {
      validateHeader(header);
      if (tag !== 'latest' && header.number !== tag) throw new BlockVerificationFailure('unexpected-height');
      assertFresh(header, now);
    }
    return [first, second] as const;
  }

  const [firstHead, secondHead] = await readHeaders('latest');
  const [lower, higher] = BigInt(firstHead.number) <= BigInt(secondHead.number)
    ? [firstHead, secondHead] : [secondHead, firstHead];
  const lag = BigInt(higher.number) - BigInt(lower.number);
  if (lag > maxHeadLag) throw new BlockVerificationFailure('head-lag');

  const height = lower.number;
  const [firstBlock, secondBlock] = await readHeaders(height);
  if (!sameHeader(firstBlock, secondBlock)) throw new BlockVerificationFailure('block-disagreement');

  if (!sameHeader(firstBlock, lower) || (lag === 0n && !sameHeader(firstBlock, higher))
    || BigInt(higher.timestamp) < BigInt(firstBlock.timestamp)
    || (lag === 1n && higher.parentHash !== firstBlock.hash)) {
    throw new BlockVerificationFailure('head-disagreement');
  }

  const block = Object.freeze(firstBlock);
  const blockRef = Object.freeze({ blockHash: block.hash, requireCanonical: true } as const);
  /**
   * Checks the deadline and selected block freshness.
   */
  function assertCurrent(): void {
    budget.assertActive();
    assertFresh(block, wallTimeSeconds());
  }
  budget.assertActive();
  return {
    block,
    blockRef,
    assertCurrent,
    async recheck(): Promise<void> {
      assertCurrent();
      const headers = await readHeaders(height);
      if (headers.some((header) => !sameHeader(header, block))) {
        throw new BlockVerificationFailure('canonical-block-changed');
      }
      budget.assertActive();
    },
  };
}
