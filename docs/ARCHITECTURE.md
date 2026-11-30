# Architecture

**Status: M8.6 release preparation complete. Native forward and reverse lookup demonstrated in MetaMask Flask.** The contract configuration below matches the pinned Helyx Names source.

The earlier Flask prototype confirmed historical RPC and runtime digest checks, abort reason propagation, and the synthetic deadline fixture. Its probes remain available to standalone tests and the diagnostic abort function is excluded from the functional bundle. The functional handler invokes only the verified lookup path. The November 27, 2026 Brave and Flask run verified native forward display, negative filtering, cache reuse and expiry, and fail-closed behavior when one RPC was blocked. The November 29, 2026 demonstration also verified native reverse name suggestions and contact integration. Underlying transport cancellation under a real stall, orphan-block canonicality, and provider independence remain open. [Manual validation](FLASK_PROTOTYPE.md#m847-manual-brave-and-flask-validation)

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

The `onNameLookup` handler accepts exactly one of `domain` or `address` with the exact CAIP-2 chain ID `eip155:29`. The manifest requests `endowment:name-lookup` with `chains` scoped to that ID and `matchers.tlds` set to `gl1`, plus `endowment:network-access` for HTTPS. The handler revalidates input and the RPC client restricts endpoint access. [Entry points](https://docs.metamask.com/snaps/reference/entry-points/#onnamelookup) · [Permissions](https://docs.metamask.com/snaps/reference/permissions/)

The handler accepts one lowercase ASCII label of 1–63 characters from `a-z`, `0-9` and interior hyphens, followed by literal `.gl1`. It rejects whitespace, uppercase, Unicode, nested labels and schemes. The forward call sends only the bare label. Reverse input requires a nonzero `0x` address with 40 hexadecimal digits. Address comparisons ignore hex case.

SDK 13.0.0 defines `DomainLookupResult` for a forward lookup and `AddressLookupResult` for a reverse lookup. The handler emits exactly one `resolvedAddresses` entry with `resolvedAddress`, `domainName`, and `protocol`, or one `resolvedDomains` entry with `resolvedDomain` and `protocol`. The protocol is `Helyx Names`. Invalid input, verified absence, and all failed verification return `null`. The handler emits no lookup or error logs. [SDK 13.0.0 handler types](https://github.com/MetaMask/snaps/blob/14d8b0c9bc541aed768435b7c1b8bd406a104863/packages/snaps-sdk/src/types/handlers/name-lookup.ts#L27-L89) · [Upstream response schema](https://github.com/MetaMask/snaps/blob/14d8b0c9bc541aed768435b7c1b8bd406a104863/packages/snaps-utils/src/handlers/name-lookup.ts#L10-L31) · [Official examples](https://docs.metamask.com/snaps/reference/entry-points/#onnamelookup)

## MetaMask forward cache and recipient freshness

Flask `13.59.0-flask.0` keeps an in-memory forward cache keyed by domain and CAIP-2 chain. It keeps up to 100 entries and reuses them for 60 seconds after lookup completion, including empty result arrays. A cache hit returns before Snap permission filtering or dispatch. The SDK provides no TTL or cache-invalidation field in the lookup response. This source covers forward dispatch. The release's send validator handles literal EVM addresses directly. [Flask cache read and dispatch](https://github.com/MetaMask/metamask-extension/blob/v13.59.0-flask.0/ui/ducks/domains.js#L102-L193) · [Cache population](https://github.com/MetaMask/metamask-extension/blob/v13.59.0-flask.0/ui/ducks/domains.js#L195-L234) · [Send recipient validator](https://github.com/MetaMask/metamask-extension/blob/v13.59.0-flask.0/ui/pages/confirmations/hooks/send/useRecipientValidation.ts#L44-L80)

The Snap's freshness limit and final recheck apply when the handler runs. A wallet cache hit can reuse the earlier recipient for nearly another minute while a registry record changes, expires, or is affected by a reorg. A cached miss can temporarily hide a newly available record. Cache expiry permits the next lookup to run. It does not schedule revalidation of an address already displayed in send or review. Manual testing observed zero Snap requests on a cached repeat and 12 new requests after expiry and re-entry. Verify the displayed recipient before approving a transaction. [Flask cache source](https://github.com/MetaMask/metamask-extension/blob/v13.59.0-flask.0/ui/ducks/domains.js#L127-L143) · [Manual validation](FLASK_PROTOTYPE.md#m847-manual-brave-and-flask-validation)

## MetaMask native reverse lookup

The native address details dialog can request reverse name
resolution for an EVM address on Genesis L1.

The November 29, 2026 Flask demonstration displayed the
suggestion `helyx.gl1` with the attribution `Proposed by Helyx Names`.

The suggested name can be selected and saved through MetaMask's
own contact interface. The Snap itself does not manage contacts
or persist resolved recipients.

Entering a literal EVM address in the send recipient field does
not by itself exercise reverse lookup. The address details dialog
provides the demonstrated reverse lookup surface.

Standard MetaMask validation remains pending allowlisting.

[Functional demonstration](DEMONSTRATION.md)

## Lookup sequence

1. Start one deadline for the full invocation. Validate inputs before network access. Use credential-free JSON-RPC POSTs to the fixed HTTPS endpoints with redirects rejected. Limit the production RPC methods to `eth_chainId`, `eth_getBlockByNumber`, `eth_getCode` and `eth_call`.
2. Verify both chain IDs and read each latest header. Choose the lower reported head height and query both providers at that exact height. Require matching heights, hashes and timestamps at the chosen height, and verify that any latest header already at that height matches the numbered read. Reject missing or inconsistent evidence, excessive head skew, stale heads or selected block, and implausible future timestamps. Use bounded, measured limits for lag and clock skew. Fail the lookup if the chosen height disagrees.
3. Pin every code and contract read on both RPCs to the same `{ blockHash, requireCanonical: true }` reference. Verify SHA-256 of the decoded runtime bytes from each RPC against the bundled fingerprint before sending lookup calldata. Reject unsupported block references, empty or malformed code, and fingerprint mismatch. [EIP-1898](https://eips.ethereum.org/EIPS/eip-1898)
4. For forward lookup, require both decoded results to agree. Accept only one ABI word with zero upper 12 bytes and a 20-byte address. Zero means unresolved. For reverse lookup, require both to agree on the canonical ABI string, including its offset, length, exact size and zero padding. An empty string means unresolved. Otherwise require a valid full `.gl1` name, then resolve its label on both RPCs at the same block. Both forward results must equal the original address.
5. Before returning a verified result, recheck the numbered block on both providers and check that it still passes the freshness limits. Verify that it matches the selected height, hash and timestamp. Return no recipient if either RPC fails, the block changes, or the shared deadline expires. Single-provider and unpinned reads are excluded.

Bound request count and enforce a per-method response byte cap on actual decoded body bytes before JSON parsing, including when length headers are absent or inaccurate. Require valid JSON-RPC 2.0 envelopes with matching IDs, a successful result and method-specific field shapes. Reject malformed data and remote errors. Abort outstanding work where supported and suppress late results. Keep all evidence invocation-local. [Threat model](THREAT_MODEL.md) · [Privacy](PRIVACY.md)

## RPC and execution budget

- `src/execution-budget.ts` runs a complete invocation against one timer and elapsed-time guard. An expired invocation yields no value. Closing the budget signals abort where available and schedules reader cleanup without waiting. Recheck the budget after asynchronous work before using a result or issuing a follow-up. The timer depends on the Snap event loop, and transport cancellation depends on the host.
- `src/rpc.ts` provides one client per invocation. Both endpoint labels share a request counter and numeric request IDs. The client enforces the fixed endpoints, read-method allowlist and canonical block-hash references for code and call requests. Fetch omits credentials and rejects redirects. There are no retries or endpoint fallbacks. The transport emits only fixed error codes and never logs request or response data.
- The client counts actual streamed bytes before strict UTF-8 decoding and JSON parsing. Caps are 2 KiB for chain ID and call responses and 64 KiB for headers and runtime code. It requires the matching numeric ID, exactly one result or error, and method-specific result shapes. Headers expose only checked number, timestamp, hash and parent hash fields. [JSON-RPC 2.0](https://www.jsonrpc.org/specification) · [EIP-1898](https://eips.ethereum.org/EIPS/eip-1898)
- The standalone diagnostic uses one five-second budget and a 25-request cap across the historical and recent-block probes. The prototype's M8.4.2 manual Flask retest passed all reported checks in 4,020 ms. Measure the functional lookup paths separately in Flask.

## Recent common block selection and recheck

`src/common-block.ts` verifies both chain IDs before reading latest headers, requests the lower height from both providers, and requires agreement on height, hash, parent hash, and timestamp. Every head already at that height must match the numbered header. The higher head must be at least as recent as the selected block. If it is exactly one block higher, its parent hash must match the selected hash. Conflicts fail at the chosen height.

| Bound | M8.4.2 policy |
| --- | --- |
| Difference in latest heights | At most 8 blocks |
| Age of latest and selected headers | At most 60 seconds |
| Future timestamp allowance | At most 5 seconds |
| Block number and timestamp | Canonical RPC quantities up to 64 bits |
| Requests to select and recheck | At most 8 across the two providers |

Freshness uses the local wall clock at whole-second precision. Thresholds are inclusive and provisional pending repeated measurements. The verifier returns the checked header, an EIP-1898 `{ blockHash, requireCanonical: true }` reference, and a recheck bound to that header. Rechecking validates the selected block’s freshness before fetching its height from both providers, then validates freshness and compares both replies with the original. The implemented resolver calls this recheck after its contract reads and before returning a verified result. Agreement expresses both providers’ reported view at the check and offers no finality guarantee. Canonicality enforcement for a known orphan remains unverified.

## Registry ABI codec

- `src/registry-abi.ts` is independent of RPC, execution budgets, and Snap APIs. The functional handler shares its input validators. The standalone diagnostic calldata remains fixed, including its deliberate zero-address probe.
- `encodeResolveCall` accepts a canonical full `.gl1` name. It encodes the bare label using a 32-byte offset, a byte-length word, and zero right padding. `encodeReverseResolveCall` accepts a nonzero 20-byte address and encodes it as a single left-padded word. Selectors come from the pinned GL1Names 5.1 ABI. [Contract ABI specification](https://docs.soliditylang.org/en/latest/abi-spec.html#strict-encoding-mode)
- `decodeResolveResult` accepts one 32-byte word with twelve zero high bytes. It returns a lowercase address or `null` for zero. `decodeReverseResolveResult` requires offset 32, a byte length of 0–67, the exact padded size and zero padding. It validates UTF-8 without stripping a BOM and accepts only a canonical `.gl1` name or the canonical empty string, which maps to `null`. Malformed responses, including bare `0x`, throw fixed errors without embedding input or response data.

## Verified registry resolution

`src/verified-registry.ts` supplies one five-second budget and one client for either direction. It validates and encodes input before issuing requests, selects a common block, verifies both provider runtimes, and rechecks canonicality before returning any observation. Six requests select the block, two fetch runtime code, and two recheck canonicality. All requests count toward the caller's limit.

`src/registry-runtime.ts` verifies the SHA-256 of the decoded runtime bytes independently from each provider against the pinned GL1Names 5.1 digest. It rejects empty, all-zero, malformed, or mismatched code and digest failures. Both runtime checks and a freshness check must succeed before either provider receives lookup calldata. Every code and contract read uses the selected canonical block hash. The shared agreement check verifies freshness again before each pair of contract calls.

- `resolveVerifiedForward` adds two forward reads for a limit of 12 requests. Both decoded results must agree. The function returns the selected block and a normalized address, or a null address for two canonical zero results, after the final numbered recheck.
- `resolveVerifiedReverse` adds two reverse reads and, for an agreed nonempty name, two forward reads on the same selected block for a limit of 14 requests. It reuses the forward agreement check with the same client and budget. Both forward addresses must equal the original address. Two canonical empty names skip the forward reads and still require the final recheck before returning a null name.

Invalid or unavailable evidence rejects the operation internally. `onNameLookup` converts all resolver failures to `null`. The resolvers emit no logs and retain no lookup results across invocations. [RPC data disclosure](PRIVACY.md)

## Upstream reuse

Use the [Helyx Names v1.0.0 source at 131e318](https://github.com/HelyxLab/helyx-names/tree/131e318) as a read-only baseline.

- The codec adapts ABI word and padding logic from `src/js/registry.js` and the selectors from `src/js/abi/GL1Names.v5.1.json`. Runtime verification adapts the fingerprint logic from `src/js/registry.js` and takes its pin and address from `src/js/registry.production.js`. Both modules record the revision and MIT attribution.
- Use `src/js/resolver-sdk.js` as a reference for missing-record behavior. Exclude its single-provider transport, runtime ABI file loading, wallet and Node integration paths, and the website's connectivity fallback.
- Preserve the semantics in `contracts/src/GL1Names.sol`. Forward resolution returns zero for an unset, missing or expired record. The contract treats a record as expired when the selected block timestamp exceeds expiry. Reverse resolution returns a selected active primary name only while it points to the account, and otherwise returns an empty string.
- Preserve MIT notices and record the source path and revision for each port. Use upstream fixtures listed in the [test plan](TEST_PLAN.md).

## Original Flask compatibility requirements

Prove custom-chain dispatch and test `fetch` with both endpoints, CORS, bounded body reads, cancellation, timers, SHA-256 via `SubtleCrypto`, and text encoding inside the actual Snap sandbox. Measure the wallet interaction and host timeout before choosing the shorter Snap deadline and exact body, head-skew and freshness limits. MetaMask documents supported globals and configurable handler timeouts. These requirements guided the original compatibility investigation. Subsequent results and remaining limitations are recorded in the [Flask validation history](FLASK_PROTOTYPE.md) and [release security review](RELEASE_SECURITY_REVIEW.md). [Execution environment](https://docs.metamask.com/snaps/learn/about-snaps/execution-environment/) · [Permissions and timeouts](https://docs.metamask.com/snaps/reference/permissions/#snap-defined-timeouts)
