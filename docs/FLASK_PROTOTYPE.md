# Flask validation and prototype history

The functional Snap exposes verified `onNameLookup` on `eip155:29`. It requests the `gl1` TLD matcher and network access. The functional handler returns only verified results or `null` and emits no lookup logs. The earlier prototype evidence below applies to the separate compatibility probes.

<a name="m83-completion-evidence"></a>

## Initial compatibility validation

**Complete on November 27, 2026.** Manual validation used Ubuntu Desktop x86_64, Brave `1.100.58` (Chromium `158.0.8127.42`), MetaMask Flask `13.59.0-flask.0`, Snaps SDK `13.0.0`, and Snap `0.1.0`.

Local installation and forward `.gl1` dispatch on `eip155:29` succeeded. The negative controls produced no dispatch for `.eth` on Genesis L1 or `.gl1` on Ethereum. Four revised runs completed in **4,040, 4,034, 3,646, and 3,648 ms** under the five-second diagnostic budget. Every reported check passed, including both RPCs’ historical EIP-1898 and runtime digest checks, encoding, SHA-256, `fetchAbort: "reason-matched"`, and `deadlineFixture: "pass"`.

At this initial compatibility checkpoint, native reverse dispatch, underlying transport cancellation, and `requireCanonical` enforcement on a known orphan block were unverified. The returned abort reason confirms the rejection seen by the Snap, and the synthetic fixture confirms that the shared budget rejects a late continuation. The historical EIP-1898 probes cover block selection and unknown-hash rejection. These results leave production execution limits and recent mainnet verification to subsequent resolver development.

<a name="m837-investigation"></a>

## Runtime and dispatch investigation

**Reverse lookup.** The documented `onNameLookup` contract accepts either `domain` or `address`. MetaMask's example handles both. In the inspected extension revision, the send recipient validator handles a valid literal EVM address directly and only sends resolvable names down the name validation path. The domain lookup selects Snaps by CAIP-2 chain and then matches the domain against TLDs or schemes. It sends `{ domain, chainId }` and reads `resolvedAddresses`. Omitting the matcher would expand forward domain dispatch on Genesis L1 while leaving the literal address path intact. The baseline keeps the matcher. A comparison would be informative if a specific extension build or wallet surface can first be shown to attempt reverse dispatch. [Entry points](https://docs.metamask.com/snaps/reference/entry-points/#onnamelookup) · [Permissions](https://docs.metamask.com/snaps/reference/permissions/#endowmentname-lookup) · [Example Snap](https://github.com/MetaMask/snaps/blob/4b58101db85df539d202ee67104655ddf690c782/packages/examples/packages/name-lookup/src/index.ts#L13-L22) · [Send recipient validator](https://github.com/MetaMask/metamask-extension/blob/9e7d561a63cde2640c167b6b319419619a3f8ae7/ui/pages/confirmations/hooks/send/useRecipientValidation.ts#L44-L80) · [Domain dispatch](https://github.com/MetaMask/metamask-extension/blob/9e7d561a63cde2640c167b6b319419619a3f8ae7/ui/ducks/domains.js#L145-L208)

**Fetch cancellation.** The inspected fetch wrapper creates a new controller, subscribes to the input signal's future abort event, and forwards its reason. It does not check whether the input signal was already aborted. This explains how the old pre-aborted probe could receive a response. The old `fail` also combined fulfilled responses with all rejections whose name differed from `AbortError`, so the original log cannot distinguish those outcomes. Upstream tests exercise aborting after starting fetch. The revised probe starts a fixed `eth_chainId` fetch and immediately aborts it with a unique reason. [Network endowment](https://github.com/MetaMask/snaps/blob/4b58101db85df539d202ee67104655ddf690c782/packages/snaps-execution-environments/src/common/endowments/network.ts#L203-L260) · [Upstream abort test](https://github.com/MetaMask/snaps/blob/4b58101db85df539d202ee67104655ddf690c782/packages/snaps-execution-environments/src/common/endowments/network.test.ts#L55-L65)

**Deadline and late work.** The extension controller pauses pending request timers during outbound network activity. Its execution environment cancels tracked networking and suppresses wrapped promise settlements at teardown. The prototype enforces its own per-invocation timer and checks the remaining budget before new RPCs and after asynchronous reads. When the budget closes, it aborts the controller where available and asks any open body readers to cancel without awaiting cleanup. A synthetic 25 ms deadline fixture uses the same budget code and releases a delayed result only after the deadline wins. It verifies that the late continuation is rejected by the guard. This fixture is independent of whether the browser stops an HTTP request. [Controller timers](https://github.com/MetaMask/snaps/blob/4b58101db85df539d202ee67104655ddf690c782/packages/snaps-controllers/src/snaps/SnapController.ts#L1834-L1855) · [Network teardown](https://github.com/MetaMask/snaps/blob/4b58101db85df539d202ee67104655ddf690c782/packages/snaps-execution-environments/src/common/endowments/network.ts#L312-L320) · [Promise teardown](https://github.com/MetaMask/snaps/blob/4b58101db85df539d202ee67104655ddf690c782/packages/snaps-execution-environments/src/common/utils.ts#L13-L47)

## Build and verify

The manual transport and execution-budget retest in Flask passed all reported checks in **4,040 ms**. That retest covered the shared RPC and execution-budget foundation with the historical fixtures. It preceded the recent-block checks.

The manual recent-block retest in Flask passed all reported checks, including recent common block selection and recheck, in **4,020 ms**. This validates the diagnostic path. The registry ABI codec is exercised by automated vectors, and the Flask handler uses its input validators.

Use Node.js 22 or later. From the repository root, run:

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run typecheck
npm run build
npm run validate:manifest
npm run check:ses
npm test
npm run serve
```

The locked development dependencies are MetaMask Snaps CLI `8.4.1`, MetaMask Snaps SDK `13.0.0` and TypeScript `5.9.3`. The lockfile marks `@swc/core@1.11.31` as the sole dependency with an install hook. Its postinstall validates the native binding and can attempt a Wasm fallback download. Validation on Linux used the locked native optional dependency with lifecycle scripts disabled. [Snaps CLI](https://docs.metamask.com/snaps/reference/cli/)

<a name="m847-manual-brave-and-flask-validation"></a>

## Manual forward validation

On November 27, 2026, the functional handler resolved `helyx.gl1`, `lucas.gl1`, and `helyxlab.gl1` in the native recipient field. Brave and Flask displayed **Address resolved via Helyx Names**. An unresolved name produced no Helyx Names recipient. The negative chain and TLD controls passed.

| Manual check | Observed result |
| --- | --- |
| Uncached forward lookup | 12 Snap RPC requests, six per provider |
| Same name and chain within 60 seconds | Zero Snap RPC requests |
| Re-entry after cache expiry | 12 new Snap RPC requests |
| Vicky blocked | Resolution failed closed |
| Vicky unblocked and cached miss expired | Resolution recovered |

This run verified native forward behavior and the wallet cache. At this forward validation checkpoint, native reverse dispatch, underlying transport cancellation during a real stall, orphan-block canonicality, and underlying RPC infrastructure separation remained unverified. The supplied icon was integrated after this reported run. Its in-wallet appearance was subsequently verified on a fresh local installation.

<a name="m848-functional-demonstration"></a>

## Initial functional demonstration

Completed on November 27, 2026.

The demonstration used the isolated Helyx Snap Dev Brave profile,
MetaMask Flask, Snap version 0.1.0, Genesis L1 (`eip155:29`),
and the local installer at `http://127.0.0.1:8080/`.

Validated implementation checkpoint: `5e7a0a7`.

| Demonstration evidence | Observed result |
| --- | --- |
| Snap management | Enabled, correct icon and version |
| Permissions | Name lookup and network access |
| `helyx.gl1` | Address resolved via Helyx Names |
| `lucas.gl1` | Address resolved via Helyx Names |
| `helyxlab.gl1` | Address resolved via Helyx Names |
| `helyx-test-27112026.gl1` | No address resolution found for this name |

Five screenshots were captured and retained separately.
The displayed recipient addresses were abbreviated by the wallet.

The demonstration remained read-only. No transaction was signed or submitted.

The implementation checkpoint passed all 169 automated tests,
TypeScript checking, build, manifest validation, and SES evaluation.

Native reverse dispatch had not yet been verified in the wallet interface at this checkpoint.
The reverse resolver and handler are already implemented and tested.
Transport cancellation during a real stall, orphan-block canonicality,
and underlying RPC infrastructure separation remained unverified at that point.

This demonstration is functional evidence, not an independent security audit.

<a name="m867-native-reverse-lookup-validation"></a>

## Native reverse lookup validation

Completed on November 29, 2026.

Native reverse lookup was demonstrated in Brave and MetaMask
Flask with the local Helyx Names Snap 0.1.0.

| Validation | Observed result |
| --- | --- |
| Registered Primary Name | helyx.gl1 |
| Native attribution | Proposed by Helyx Names |
| Address without a Primary Name | No Helyx Names suggestion |
| Contact integration | Suggested name saved through MetaMask |
| Transaction signing or submission | None |

The demonstrated wallet surface was the native address details
dialog reached through a clickable recipient address in the
send review interface.

Selecting the Nickname field displayed the verified name
suggestion. Saving the suggested contact was a MetaMask action,
not persistent storage managed by the Snap.

Five additional screenshots and a reverse demonstration video
were retained separately.

All four subsequent read-only mainnet smoke tests passed.

See the [functional demonstration](DEMONSTRATION.md)
and [release security review](RELEASE_SECURITY_REVIEW.md).

## Test the functional handler in Flask

1. Use an isolated browser profile with only MetaMask Flask and an unfunded test account. Add or select Genesis L1 with chain ID `29` and a [configured RPC URL](ARCHITECTURE.md#registry-configuration). Record the browser and extension versions. [Install MetaMask Flask](https://docs.metamask.com/snaps/get-started/install-flask/)
2. Open `http://127.0.0.1:8080/`, select **Install local Snap**, and review the two permissions. The local Snap ID is `local:http://127.0.0.1:8080`. Remove the prior local build before reinstalling the same version. [Connect to a Snap](https://docs.metamask.com/snaps/how-to/connect-to-a-snap/)
3. In the Genesis L1 send recipient field, enter `helyx.gl1`. Confirm that Helyx Names supplies the expected recipient `0x2700fc08b43736222d2044360e13d1659e4ffa26`, the current positive fixture in the mainnet smoke suite. Record the time from entry until the result appears. Stop at the recipient screen.
4. Try the unregistered test fixture `m844-unregistered-9e3db7c4a186502f.gl1`. Expect no Helyx Names recipient. Try `.eth` on Genesis L1 and `.gl1` on Ethereum as negative controls for Helyx dispatch. A different resolver may supply its own result.
5. Use the extension's Network panel to compare an uncached lookup, a repeat of the exact name on the same chain within 60 seconds of completion, and a re-entry after 60 seconds. In Brave, start from `brave://extensions` and inspect Flask's `offscreen.html` view where available. Count lookup POSTs to the two RPCs and exclude preflight requests and ordinary wallet RPC activity. The inspected release can skip Snap dispatch for the repeat and can dispatch again when the name is re-entered after expiry. Expiry alone will not refresh a displayed result. Use the fixed public fixtures and record counts and timings without exporting request or response bodies. [Debug a Snap](https://docs.metamask.com/snaps/how-to/debug-a-snap/) · [Cache and recipient freshness](ARCHITECTURE.md#metamask-forward-cache-and-recipient-freshness)
6. Where DevTools controls the actual Snap network context, block one configured RPC or delay it beyond five seconds. Retry the positive fixture after its host cache entry has expired. Confirm a failed invocation supplies no Helyx Names result and a delayed response causes no later lookup stage. Restore the network settings and wait out any cached miss before retesting. Record if DevTools could not affect the Snap context.
7. Test native reverse lookup using the public resolving address from step 3. Enter the literal EVM address in Send, leave the amount at zero, and advance only to the unsigned review screen if available. Open the clickable recipient address and select the Nickname field without entering a name. Expect `Maybe: helyx.gl1` with `Proposed by Helyx Names`. Repeat with the no-primary fixture `0x0000000000000000000000000000000000000001` and expect no Helyx Names suggestion. Cancel the review without signing or submitting a transaction. Record the available wallet surface and observed result. Literal address entry alone does not exercise reverse lookup. `npm test` covers the reverse handler, and `npm run test:mainnet:reverse` checks the real resolver outside Flask.
8. Stop the installer with Ctrl+C. Keep validation read-only.

## Earlier prototype evidence

- Probe calls use fixed historical fixtures and headers from the two configured RPCs. RPCs receive no entered names or addresses. Probe summaries contain only fixed endpoint labels, status codes and elapsed time.
- Both endpoints first receive `eth_chainId`. After a matching result, the prototype reads the deployment header and tests EIP-1898 `eth_getCode` and `eth_call` against the deployment block, its predeployment parent and an unknown hash. The call fixture is `reverseResolve` with the zero address. The expected change across blocks helps detect a provider silently reading latest. An unknown hash tests rejection. A controlled noncanonical hash is still needed to verify enforcement of `requireCanonical` on a known orphan. [EIP-1898](https://eips.ethereum.org/EIPS/eip-1898)
- A passing `chainId` also confirms that the HTTPS request and bounded streaming read worked. `fetch-failed` alone cannot distinguish CORS, DNS, TLS or other fetch failures. Inspect browser network diagnostics for the cause. Streaming is required for this probe and an unavailable reader is recorded as `stream-unavailable`.
- The standalone probes use a five-second shared deadline for up to 25 fetch attempts per invocation, including the cancellation probe, the 16 historical requests, and up to eight recent-block requests. It caps response bodies at 2 KiB for chain ID and call results, or 64 KiB for headers and runtime code. The [recent-block bounds](ARCHITECTURE.md#recent-common-block-selection-and-recheck) are provisional. Automated tests cover stalled fetches and body reads, including an unavailable controller and a reader cancellation that never settles.
- For `fetchAbort`, `reason-matched` means the original cancellation reason reached the caller, and `abort-error` means the fetch rejected with that standard name. `other-rejection` is inconclusive. `fulfilled` means the request delivered a response despite the abort attempt. `pending` means no probe result was accepted before the summary, and `unsupported` means the controller was missing. No raw exception data is logged.
- The four revised Brave/Flask runs confirmed forward dispatch, HTTPS and streamed RPC reads, historical checks, abort reason propagation, and synthetic deadline enforcement. At that prototype checkpoint, a controlled transport stall, native reverse dispatch, orphan-block canonicality, and production budget measurements remained open. [Execution environment](https://docs.metamask.com/snaps/learn/about-snaps/execution-environment/)

A live run of the revised probe in Node reported `reason-matched` and `deadlineFixture: "pass"`. The overall deadline expired at 5,005 ms while FirstTensor still had a historical call pending. This is separate from the Brave/Flask observation above.
