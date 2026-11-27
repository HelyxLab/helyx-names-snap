# Architecture

**Status: Production resolver planned.** The contract configuration below matches the pinned Helyx Names source.

The [local Flask prototype](FLASK_PROTOTYPE.md) exercises the sandbox with fixed fixtures and returns `null` for every lookup. Manual Brave/Flask validation confirmed forward dispatch, negative filtering, the historical RPC and runtime digest checks, abort reason propagation, and the synthetic deadline fixture. Native reverse dispatch, underlying transport cancellation, orphan-block canonicality and verification at a recent mainnet block remain open.

## Registry configuration

| Item | Value |
| --- | --- |
| Network | Genesis L1 mainnet |
| Chain ID | `29` (`0x1d` in JSON-RPC) |
| CAIP-2 | `eip155:29` |
| TLD | `.gl1` |
| Registry | GL1Names 5.1 at `0x37fC8a647Ef9b366ee9c9181Ca739439c9d292DF` |
| Forward | `resolve(string)` · `0x461a4478` |
| Reverse | `reverseResolve(address)` · `0x9af8b7aa` |
| Runtime SHA-256 | `0x627881a492bcfc5fbdaa06451ddd4850d1a0901dc39d19222ca9e3527c628f4d` |
| RPC 1 | `https://evm.genesisl1.firsttensor.com` |
| RPC 2 | `https://evm.vicky.gl1infra.online` |

## MetaMask boundary

The planned `onNameLookup` handler accepts exactly one of `domain` or `address` with the exact CAIP-2 chain ID `eip155:29`. Request `endowment:name-lookup` with `chains` scoped to that ID and `matchers.tlds` set to `gl1`, plus `endowment:network-access` for HTTPS. Check inputs again inside the handler. Network access exposes `fetch`, so endpoint restrictions belong in the Snap. Confirm dispatch in Flask for both input types with the chain and TLD filters enabled. [Entry points](https://docs.metamask.com/snaps/reference/entry-points/) · [Permissions](https://docs.metamask.com/snaps/reference/permissions/) · [Custom name resolution](https://docs.metamask.com/snaps/features/custom-name-resolution/)

Accept a single lowercase ASCII label of 1–63 characters from `a-z`, `0-9` and interior hyphens, followed by literal `.gl1`. Reject whitespace, uppercase, Unicode, nested labels and schemes. Send only the bare label to Solidity. For reverse input require exactly `0x` and 40 hexadecimal digits and reject zero. Compare addresses as bytes. Return one `resolvedAddresses` entry with `resolvedAddress`, `domainName` and `protocol`, or one `resolvedDomains` entry with `resolvedDomain` and `protocol`. Use `Helyx Names` as the protocol label. Return `null` for unsupported inputs, unresolved records or failed verification. Confirm how MetaMask presents a null result in Flask.

## Lookup sequence

1. Start one deadline for the full invocation. Validate inputs before network access. Use credential-free JSON-RPC POSTs to the fixed HTTPS endpoints with redirects rejected. Limit the production RPC methods to `eth_chainId`, `eth_getBlockByNumber`, `eth_getCode` and `eth_call`.
2. Verify both chain IDs and read each latest header. Choose the lower reported head height and query both providers at that exact height. Require matching heights, hashes and timestamps at the chosen height, and verify that any latest header already at that height matches the numbered read. Reject missing or inconsistent evidence, excessive head skew, stale heads or selected block, and implausible future timestamps. Use bounded, measured limits for lag and clock skew. Fail the lookup if the chosen height disagrees.
3. Pin every code and contract read on both RPCs to the same `{ blockHash, requireCanonical: true }` reference. Verify SHA-256 of the decoded runtime bytes from each RPC against the bundled fingerprint before sending lookup calldata. Reject unsupported block references, empty or malformed code, and fingerprint mismatch. [EIP-1898](https://eips.ethereum.org/EIPS/eip-1898)
4. For forward lookup, require both decoded results to agree. Accept only one ABI word with zero upper 12 bytes and a 20-byte address. Zero means unresolved. For reverse lookup, require both to agree on the canonical ABI string, including its offset, length, exact size and zero padding. An empty string means unresolved. Otherwise require a valid full `.gl1` name, then resolve its label on both RPCs at the same block. Both forward results must equal the original address.
5. Before returning a verified result, recheck the numbered block on both providers and check that it still passes the freshness limits. Verify that it matches the selected height, hash and timestamp. Return no recipient if either RPC fails, the block changes, or the shared deadline expires. Single-provider and unpinned reads are excluded.

Bound request count and enforce a per-method response byte cap on actual decoded body bytes before JSON parsing, including when length headers are absent or inaccurate. Require valid JSON-RPC 2.0 envelopes with matching IDs, a successful result and method-specific field shapes. Reject malformed data and remote errors. Abort outstanding work where supported and suppress late results. Keep all evidence invocation-local. [Threat model](THREAT_MODEL.md) · [Privacy](PRIVACY.md)

## Upstream reuse

Use the [Helyx Names v1.0.0 source at 131e318](https://github.com/HelyxLab/helyx-names/tree/131e318) as a read-only baseline.

- Port the relevant label checks, ABI encoding and decoding, and runtime fingerprint logic from `src/js/registry.js`. Bundle only required metadata from `src/js/abi/GL1Names.v5.1.json` and deployment constants from `src/js/registry.production.js`.
- Use `src/js/resolver-sdk.js` as a reference for missing-record behavior. Exclude its single-provider transport, runtime ABI file loading, wallet and Node integration paths, and the website's connectivity fallback.
- Preserve the semantics in `contracts/src/GL1Names.sol`. Forward resolution returns zero for an unset, missing or expired record. The contract treats a record as expired when the selected block timestamp exceeds expiry. Reverse resolution returns a selected active primary name only while it points to the account, and otherwise returns an empty string.
- Preserve MIT notices and record the source path and revision for each port. Use upstream fixtures listed in the [test plan](TEST_PLAN.md).

## Flask gate and open parameters

Prove custom-chain dispatch and test `fetch` with both endpoints, CORS, bounded body reads, cancellation, timers, SHA-256 via `SubtleCrypto`, and text encoding inside the actual Snap sandbox. Measure the wallet interaction and host timeout before choosing the shorter Snap deadline and exact body, head-skew and freshness limits. MetaMask documents supported globals and configurable handler timeouts. The specific API combinations and endpoint behavior still need verification. [Execution environment](https://docs.metamask.com/snaps/learn/about-snaps/execution-environment/) · [Permissions and timeouts](https://docs.metamask.com/snaps/reference/permissions/#snap-defined-timeouts)
