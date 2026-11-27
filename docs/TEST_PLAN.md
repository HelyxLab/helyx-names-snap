# Test plan

**Status: Planned.** Record the commit, toolchain, browser and extension versions, date, cases and outcomes when tests run. Use public or synthetic inputs and exclude sensitive lookup data from artifacts.

## M8.3 completion and M8.4 follow-up

The [Flask prototype guide](FLASK_PROTOTYPE.md#m83-completion-evidence) records completed M8.3 validation. Carry native reverse dispatch, underlying transport cancellation, and orphan-block canonicality forward as open cases. During M8.4, measure production limits and test rejection and late-result handling even when a transport operation ignores cancellation.

- Use a minimal Snap in an isolated Flask test environment. Verify `.gl1` send-field dispatch on `eip155:29` and record how Flask presents a null result. Confirm the chain and TLD filters. A native reverse lookup requires a wallet surface that dispatches an address request. Record that surface and extension version if one is found. Stop before signing or submitting a transaction.
- Confirm access to both fixed HTTPS RPCs from the sandbox. Check CORS, credential omission, redirect rejection, response streaming with byte limits, cancellation and behavior when a request or body stalls. Verify a known SHA-256 fixture with `SubtleCrypto`, plus text encoding and timers in the actual runtime.
- Use read-only RPC fixtures and probes to check that both endpoints honor EIP-1898 for `eth_getCode` and `eth_call`. Use known blocks, an unknown hash and, where controlled fixtures permit, a noncanonical hash with `requireCanonical: true`. Confirm providers do not silently read latest. Record any inability to prove canonicality handling.
- Measure normal and slow paths against wallet and host limits. Choose and record the overall deadline, response caps, request-count bound, maximum head skew, freshness and clock-skew thresholds. Missing custom-chain dispatch, unusable sandbox primitives or unsupported pinned reads block the full resolver.

## Automated and adversarial tests

| Area | Planned cases and expectations |
| --- | --- |
| Handler | Exact chain and namespace. Reject missing or dual lookup fields, wrong types, bare or nested labels, schemes, confusables, uppercase, whitespace, trailing newline, leading or trailing hyphens, overlong labels, malformed addresses and zero input before any fetch. Accept boundary-length valid labels, interior hyphens and valid mixed-case hexadecimal addresses. |
| ABI | Check both selectors and calldata, including bare labels and address padding. Check forward zero and nonzero outputs, upper address padding, exact word length, reverse empty and maximum-length outputs, offset and length bounds, zero padding, canonical ASCII and absence of extra bytes. |
| RPC transport | Exercise mismatched IDs, invalid envelopes, malformed JSON and method data, errors with result fields, outages, rate limits, TLS or CORS failure and redirects. Exercise oversized, chunked or compressed bodies and missing or misleading length headers. Confirm only fixed endpoints and read methods can be contacted. |
| Chain and registry identity | Cover equal and acceptably skewed heads, wrong chain, missing or malformed headers, stale and future timestamps, excessive height skew, hash or timestamp disagreement, reorg at final recheck, expired evidence before return, rejected EIP-1898 reads, and empty, malformed or incorrect bytecode from either endpoint. Require the same canonical block reference everywhere. |
| Lookup agreement | Unanimous valid forward and reverse successes, unanimous unresolved outcomes, one-sided absence, divergent addresses or names, and reverse results that fail forward verification on either provider. Exercise missing, unset, expired and changed primary records and the contract expiry boundary using fixtures. |
| Execution and privacy | Stall each phase, including response bodies and the final recheck. Verify shared deadline, request and byte bounds, ignored late results, isolation across overlapping invocations, absent fallback, and no persistent data or telemetry. Ensure raw inputs and RPC errors stay out of diagnostics. |

Use the upstream SDK, reverse ABI and identity fixtures in `tests/resolver-sdk.test.mjs`, `tests/reverse-resolution.test.mjs` and `tests/registry-identity.test.mjs`. Use `tests/genesis-read-only.test.mjs` and `tests/genesis-verification.test.mjs` for reference patterns around fixed provider pairs, shared deadlines and rechecks, and `contracts/test/GL1Names.reverse.t.sol` for primary-name and expiry behavior. [Upstream v1.0.0 at 131e318](https://github.com/HelyxLab/helyx-names/tree/131e318)

## Mainnet, integration and release

- In read-only mainnet validation, compare the pinned runtime digest on both RPCs and verify agreed outputs with known public positive and unresolved examples. Record expiry or reorg behavior with fixtures when live examples cannot be reproduced safely. Record block identifiers and observed latency.
- In private integration, test installation through the existing Helyx Names frontend and subsequent native lookups in Flask. Cover chain changes, a missing name, provider failure and the visible result when other name resolvers are installed if applicable.
- Inspect the final manifest, package tarball, permissions and scan results. Verify the published package in Flask. Once allowlisted, test fresh installation and native forward and reverse lookup with the exact version in standard MetaMask before public integration. See the [approval checklist](APPROVAL_CHECKLIST.md).
