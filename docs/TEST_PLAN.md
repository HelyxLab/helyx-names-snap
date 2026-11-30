# Test plan

**Status: Automated validation and published-package Flask validation complete; allowlisting and standard extension validation pending.** Record the commit, toolchain, browser and extension versions, date, cases and outcomes when tests run. Use public or synthetic inputs and exclude sensitive lookup data from artifacts.

<a name="m83-completion-and-m84-follow-up"></a>

## Sandbox and compatibility checks

The [Flask validation guide](FLASK_PROTOTYPE.md#manual-forward-validation) records the successful November 27, 2026 native forward validation. The November 29, 2026 [functional demonstration](DEMONSTRATION.md) also records native reverse validation. Transport cancellation under a real stall, orphan-block canonicality, and underlying RPC infrastructure separation remain unverified.

- Use a minimal Snap in an isolated Flask test environment. Verify `.gl1` send-field dispatch on `eip155:29` and record how Flask presents a null result. Confirm the chain and TLD filters. For native reverse lookup, use the address details dialog and Nickname field documented in the [Flask validation guide](FLASK_PROTOTYPE.md#test-the-functional-handler-in-flask). Record the wallet surface and extension version. Stop before signing or submitting a transaction.
- Confirm access to both fixed HTTPS RPCs from the sandbox. Check CORS, credential omission, redirect rejection, response streaming with byte limits, cancellation and behavior when a request or body stalls. Verify a known SHA-256 fixture with `SubtleCrypto`, plus text encoding and timers in the actual runtime.
- Use read-only RPC fixtures and probes to check that both endpoints honor EIP-1898 for `eth_getCode` and `eth_call`. Use known blocks, an unknown hash and, where controlled fixtures permit, a noncanonical hash with `requireCanonical: true`. Confirm providers do not silently read latest. Record any inability to prove canonicality handling.
- Measure normal and slow paths against wallet and host limits. Choose and record the overall deadline, response caps, request-count bound, maximum head skew, freshness and clock-skew thresholds. Missing custom-chain dispatch, unusable sandbox primitives or unsupported pinned reads block the full resolver.

## Automated and adversarial tests

The transport test suite adds tests to `npm test` alongside the Flask diagnostic tests. They exercise wrong IDs and versions, malformed JSON and UTF-8, invalid error and result shapes, endpoint and method limits, mandatory block pins, redirect rejection, stream caps with misleading or absent length headers, expired and overlapping budgets, and cleanup when cancellation is ignored. The manual transport retest in Flask passed all reported checks in 4,040 ms.

The common-block suite adds automated coverage for the [explicit bounds](ARCHITECTURE.md#recent-common-block-selection-and-recheck), wrong chain IDs, malformed and unavailable evidence, lower-height selection in either provider order, head and numbered-block disagreement, reorgs, staleness during recheck, and expiry with late responses. Its manual Flask retest passed all reported checks, including selection and recheck, in 4,020 ms.

A live Node run of the common-block verifier completed selection and canonical recheck against both Genesis L1 RPCs in 1,772 ms. This was a read-only block check with the shared budget. It provides one timing sample outside Flask.

In a live Node smoke test, Vicky completed all fixed historical probes. The shared budget expired at 5,004 ms with FirstTensor still pending. The abort reason and synthetic deadline fixture passed. This run exercises the extracted code outside Flask and leaves production latency and underlying browser transport cancellation open.

The ABI suite adds isolated codec vectors to `npm test`. Tests verify both pinned selectors, every supported label length, address padding, exact word and string lengths, invalid offsets and padding, malformed UTF-8 and BOM rejection, the zero and empty results, and the `.gl1` namespace.

The forward resolver suite covers cases for the two-provider runtime gate, exact request order and count, same-block pins, invalid input without network access, disagreement and one-sided zero, canonical zero, bad ABI and RPC envelopes, stale and changed blocks, partial outages, and late digests or responses.

The reverse resolver suite covers cases for invalid addresses, two-provider runtime gating, reverse disagreement and malformed results, same-block forward proof disagreement or mismatch, verified absence with no forward reads, canonical rechecks, stale evidence, provider failures, and late responses. The tests check that successful lookups send at most 14 requests with one block selection and one runtime check per provider.

The handler suite tests the real `onNameLookup` handler over mocked RPCs and digests. It verifies the exact SDK response shapes, invalid requests without network access, verified absence, provider and verification failures, no Snap lookup logs, no automatic probe calls or Snap cache, and null after expiry even if a response arrives late. The compatibility probe suite still invokes the probes directly. [Manual Flask and host cache validation](FLASK_PROTOTYPE.md#test-the-functional-handler-in-flask)

<a name="m847-implementation-review"></a>

## Implementation review

| Area | Findings and remaining exposure |
| --- | --- |
| Correctness and trust | Verified the exact chain and namespace validation, fixed registry and endpoints, per-provider runtime digest gate, shared canonical block pin, strict ABI responses, and final recheck. The reverse path still requires same-block forward agreement. Both providers must succeed. Agreement depends on the providers' reported state. Underlying RPC infrastructure separation and orphan-block enforcement remain unverified. |
| Privacy and wallet cache | The functional path emits no lookup logs or telemetry and retains no recipient cache. Providers receive the required lookup calldata and connection metadata. MetaMask's own cache reused the verified result without new RPCs during the manual test. It also held a miss after the blocked provider recovered. |
| Concurrency and resources | Each invocation has an isolated request counter, abort signal, and five-second deadline. An active phase issues at most two parallel requests. The caps are 12 total requests for forward or reverse absence, 14 for a named reverse lookup, and 2 KiB or 64 KiB of decoded response bytes per request depending on method. The review aligned the final deadline decision and elapsed time to a single clock sample. The Snap has no aggregate concurrency cap across host invocations. Late values are discarded even if the transport ignores cancellation. Cancellation during an actual browser stall remains unverified. |
| Dependencies and build tooling | The lockfile and versions are unchanged. npm audit flagged 33 development-graph entries, including propagated findings, with 23 moderate and 10 low. Underlying advisories include `bn.js`, `elliptic`, `minimatch`, and `uuid`. The production-only audit reported zero findings. Webpack inventory showed only local application modules and Webpack runtime helpers in the bundle. Treat the development audit as a build-time risk for release review. Snapper was pending at this checkpoint. Subsequent scanner results and dispositions are recorded in the [release security review](RELEASE_SECURITY_REVIEW.md). |
| Artifact and icon | `dist/bundle.js` measured 9,738 bytes raw and 3,795 bytes with `gzip -n`, down from 10,139 and 3,922 bytes before removing the diagnostic abort path. The original 832-byte, 36 × 36 SVG is included in the manifest checksum and served by the loopback installer. The byte-identical artwork passed CLI validation and a local 32 px circular-crop render on light and dark backgrounds. The circle clips the outer corners as expected. The package dry run included only the bundle, manifest, icon, and npm's standard package metadata, README, and license. [MetaMask icon guidelines](https://docs.metamask.com/snaps/learn/best-practices/design-guidelines/#optimize-your-metadata) |

The November 27, 2026 Brave and Flask validation passed native forward resolution, unresolved-name behavior, negative chain and TLD controls, cache reuse and expiry, and fail-closed behavior and recovery when Vicky was blocked. [Manual evidence](FLASK_PROTOTYPE.md#manual-forward-validation)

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

Run `npm run test:mainnet` with network access to exercise the actual verified forward function on both Genesis L1 RPCs. The fixed positive fixture is `helyx.gl1`. The fixed negative fixture is `m844-unregistered-9e3db7c4a186502f.gl1`. A read-only preflight confirmed registration versions of 1 and 0 respectively at block `0xd74a44` on both providers, plus a nonzero result for the registered fixture and zero for the unregistered fixture. The smoke runner reports outcome, block identifiers, and elapsed time by fixture category. The fixture records can change on-chain. Keep this test separate from the offline suite.

The initial forward Node smoke run passed both fixtures at block `0xd74a51` (`0x2b40aff0db340a266b5d1b3f2d27d74d003bdc6887278f58117fbf8596648f13`). The registered lookup took 2,444 ms and the unregistered lookup took 1,274 ms. Both timings include selection, runtime verification, contract reads, and the final recheck. Their end-to-end Flask validation was pending at that forward resolver checkpoint.

Run `npm run test:mainnet:reverse` separately with network access. A read-only preflight at block `0xd74a91` confirmed that both providers returned `helyx.gl1` for the registered fixture's resolving address and no primary name for `0x0000000000000000000000000000000000000001`. The positive smoke case verifies the returned name and its same-block forward mapping. The absence case verifies two empty results and the final recheck. The runner reports categories, block IDs, and timings.

The initial reverse Node smoke run passed both reverse fixtures at block `0xd74a9b` (`0x662733916eb20e0dce1ada811523c7379a1f19ee18fe43af2bda0f03c50fa6e7`). The primary lookup took 2,682 ms and verified absence took 1,488 ms. The forward regression smoke at the same block passed in 2,447 ms for the registered fixture and 1,282 ms for the unregistered fixture. These are Node timings. End-to-end Flask testing was deferred to subsequent milestones.

The functional handler Node retest passed all four resolver fixtures at block `0xd74adf`. The bundled handler also matched the MetaMask response schema and expected public fixture for forward and reverse lookups in 2,467 ms and 1,487 ms respectively. This exercised the built handler and real RPCs outside Flask. Wallet presentation, browser cache behavior, and native reverse dispatch still required manual evidence at that handler checkpoint.

During the implementation review, both read-only smoke suites passed again. Three additional sequential Node samples per case covered blocks `0xd74bc1` through `0xd74bc3`. Timings include selection, both runtime checks, pinned contract reads, and final recheck. These are resolver timings without the wallet cache or browser rendering.

| Mainnet fixture | Minimum | Median | Maximum |
| --- | ---: | ---: | ---: |
| Forward, registered | 1,463 ms | 1,471 ms | 2,452 ms |
| Forward, unregistered | 1,264 ms | 1,458 ms | 1,460 ms |
| Reverse, primary | 1,480 ms | 1,664 ms | 1,676 ms |
| Reverse, no primary | 1,461 ms | 1,463 ms | 1,470 ms |

The final bundled handler also matched the upstream response schema and expected public fixture in 2,451 ms forward and 1,482 ms reverse when invoked from Node.

<a name="m867-validation-results"></a>

### November 29 validation results

On November 29, 2026, both mainnet smoke suites passed again.

| Test | Verified block | Resolver time | Result |
| --- | --- | ---: | --- |
| Forward, registered | 0xd78074 | 2,426 ms | PASS |
| Forward, unregistered | 0xd78074 | 1,277 ms | PASS |
| Reverse, primary | 0xd780b0 | 4,298 ms | PASS |
| Reverse, no primary | 0xd780b0 | 1,800 ms | PASS |

Verified block hashes:

- Forward: `0x7bac1cae19bed113851ce45ae216d1d4ae0aaeac233bb6678a8d2ee6c604700c`
- Reverse: `0x9937daa5a585ed967b18deda34916906782e1c85b03aa3e4a01640cb036e3f58`

Native Flask forward and reverse lookup, negative lookup
behavior, Helyx Names attribution, and contact integration
were demonstrated.

The local evidence archive contains ten screenshots and two
video recordings in original and converted formats.
All fourteen evidence files passed SHA-256 verification.

See the [functional demonstration](DEMONSTRATION.md)
and [release security review](RELEASE_SECURITY_REVIEW.md).

<a name="m874-published-package-validation"></a>

### Published package validation

On November 29, 2026 (Brazil local date), the exact published npm
package `helyx-names-snap@0.1.0` passed the registry archive SHA-256
comparison and was installed using Snap Install Tester in Brave with
MetaMask Flask. Snap ID: `npm:helyx-names-snap`.

| Case | Result |
| --- | --- |
| Published archive integrity | PASS |
| Installation and activation | PASS |
| Identity, icon, description, version and permissions | PASS |
| Forward lookup: helyx.gl1 | PASS |
| Forward lookup: unregistered name | PASS |
| Reverse lookup: registered Primary Name | PASS |
| Reverse lookup: no Primary Name | PASS |

Six screenshots were added to the evidence archive. All 20 evidence
files passed SHA-256 verification. No transaction was signed or submitted.
See [Functional Demonstration](DEMONSTRATION.md) and
[Release Security Review](RELEASE_SECURITY_REVIEW.md).

### Remaining release validation

The earlier private website integration checkpoint also recorded revocation during a pending confirmation and full screen-reader testing as outstanding. The screen-reader validation is deferred.

- In read-only mainnet validation, compare the pinned runtime digest on both RPCs and verify agreed outputs with known public positive and unresolved examples. Record expiry or reorg behavior with fixtures when live examples cannot be reproduced safely. Record block identifiers and observed latency.
- In private integration, test installation through the existing Helyx Names frontend and subsequent native lookups in Flask. Cover chain changes, a missing name, provider failure and the visible result when other name resolvers are installed if applicable.
- Once allowlisted, test fresh installation and native forward and reverse lookup with the exact published version in standard MetaMask before public integration. See the [approval checklist](APPROVAL_CHECKLIST.md).
