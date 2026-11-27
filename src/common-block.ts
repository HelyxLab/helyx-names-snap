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

function validateHeader(header: RpcBlockHeader) {
  // The client checks encoding. Limit each quantity to 64 bits before converting it.
  if (header.number.length > 18 || header.timestamp.length > 18 || header.hash === zeroHash) {
    throw new BlockVerificationFailure('invalid-header');
  }
}

function assertFresh(header: RpcBlockHeader, now: bigint) {
  const timestamp = BigInt(header.timestamp);
  if (timestamp < now - maxAgeSeconds) throw new BlockVerificationFailure('stale-block');
  if (timestamp > now + maxFutureSeconds) throw new BlockVerificationFailure('future-block');
}

function wallTimeSeconds() {
  return BigInt(Math.floor(Date.now() / 1000));
}

function sameHeader(left: RpcBlockHeader, right: RpcBlockHeader) {
  return left.number === right.number && left.timestamp === right.timestamp
    && left.hash === right.hash && left.parentHash === right.parentHash;
}

export async function selectCommonBlock(rpc: RpcClient, budget: ExecutionBudget) {
  const chains = await Promise.all(rpcEndpoints.map((endpoint) => rpc.request(endpoint, 'eth_chainId', [])));
  budget.assertActive();
  if (chains.some((chain) => chain !== chainId)) throw new BlockVerificationFailure('wrong-chain');

  async function readHeaders(tag: string) {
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
  function assertCurrent() {
    budget.assertActive();
    assertFresh(block, wallTimeSeconds());
  }
  budget.assertActive();
  return {
    block,
    blockRef,
    assertCurrent,
    async recheck() {
      assertCurrent();
      const headers = await readHeaders(height);
      if (headers.some((header) => !sameHeader(header, block))) {
        throw new BlockVerificationFailure('canonical-block-changed');
      }
      budget.assertActive();
    },
  };
}
