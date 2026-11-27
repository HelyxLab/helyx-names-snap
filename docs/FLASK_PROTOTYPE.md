# Flask compatibility prototype

The local `0.1.0` build logs sanitized diagnostics and always returns `null`. It asks for name lookup on `eip155:29` with the `gl1` TLD matcher and for network access. It exposes only `onNameLookup`.

## M8.3 completion evidence

**Complete on November 27, 2026.** Manual validation used Ubuntu Desktop x86_64, Brave `1.100.58` (Chromium `158.0.8127.42`), MetaMask Flask `13.59.0-flask.0`, Snaps SDK `13.0.0`, and Snap `0.1.0`.

Local installation and forward `.gl1` dispatch on `eip155:29` succeeded. The negative controls produced no dispatch for `.eth` on Genesis L1 or `.gl1` on Ethereum. Four revised runs completed in **4,040, 4,034, 3,646, and 3,648 ms** under the five-second diagnostic budget. Every reported check passed, including both RPCs’ historical EIP-1898 and runtime digest checks, encoding, SHA-256, `fetchAbort: "reason-matched"`, and `deadlineFixture: "pass"`.

Native reverse dispatch, underlying transport cancellation, and `requireCanonical` enforcement on a known orphan block remain unverified. The returned abort reason confirms the rejection seen by the Snap, and the synthetic fixture confirms that the shared budget rejects a late continuation. The historical EIP-1898 probes cover block selection and unknown-hash rejection. These results leave production execution limits and recent mainnet verification to M8.4.

## M8.3.7 investigation

**Reverse lookup.** The documented `onNameLookup` contract accepts either `domain` or `address`. MetaMask's example handles both. In the inspected extension revision, the send recipient validator handles a valid literal EVM address directly and only sends resolvable names down the name validation path. The domain lookup selects Snaps by CAIP-2 chain and then matches the domain against TLDs or schemes. It sends `{ domain, chainId }` and reads `resolvedAddresses`. Omitting the matcher would expand forward domain dispatch on Genesis L1 while leaving the literal address path intact. The baseline keeps the matcher. A comparison would be informative if a specific extension build or wallet surface can first be shown to attempt reverse dispatch. [Entry points](https://docs.metamask.com/snaps/reference/entry-points/#onnamelookup) · [Permissions](https://docs.metamask.com/snaps/reference/permissions/#endowmentname-lookup) · [Example Snap](https://github.com/MetaMask/snaps/blob/4b58101db85df539d202ee67104655ddf690c782/packages/examples/packages/name-lookup/src/index.ts#L13-L22) · [Send recipient validator](https://github.com/MetaMask/metamask-extension/blob/9e7d561a63cde2640c167b6b319419619a3f8ae7/ui/pages/confirmations/hooks/send/useRecipientValidation.ts#L44-L80) · [Domain dispatch](https://github.com/MetaMask/metamask-extension/blob/9e7d561a63cde2640c167b6b319419619a3f8ae7/ui/ducks/domains.js#L145-L208)

**Fetch cancellation.** The inspected fetch wrapper creates a new controller, subscribes to the input signal's future abort event, and forwards its reason. It does not check whether the input signal was already aborted. This explains how the old pre-aborted probe could receive a response. The old `fail` also combined fulfilled responses with all rejections whose name differed from `AbortError`, so the original log cannot distinguish those outcomes. Upstream tests exercise aborting after starting fetch. The revised probe starts a fixed `eth_chainId` fetch and immediately aborts it with a unique reason. [Network endowment](https://github.com/MetaMask/snaps/blob/4b58101db85df539d202ee67104655ddf690c782/packages/snaps-execution-environments/src/common/endowments/network.ts#L203-L260) · [Upstream abort test](https://github.com/MetaMask/snaps/blob/4b58101db85df539d202ee67104655ddf690c782/packages/snaps-execution-environments/src/common/endowments/network.test.ts#L55-L65)

**Deadline and late work.** The extension controller pauses pending request timers during outbound network activity. Its execution environment cancels tracked networking and suppresses wrapped promise settlements at teardown. The prototype enforces its own per-invocation timer and checks the remaining budget before new RPCs and after asynchronous reads. When the budget closes, it aborts the controller where available and asks any open body readers to cancel without awaiting cleanup. A synthetic 25 ms deadline fixture uses the same budget code and releases a delayed result only after the deadline wins. It verifies that the late continuation is rejected by the guard. This fixture is independent of whether the browser stops an HTTP request. [Controller timers](https://github.com/MetaMask/snaps/blob/4b58101db85df539d202ee67104655ddf690c782/packages/snaps-controllers/src/snaps/SnapController.ts#L1834-L1855) · [Network teardown](https://github.com/MetaMask/snaps/blob/4b58101db85df539d202ee67104655ddf690c782/packages/snaps-execution-environments/src/common/endowments/network.ts#L312-L320) · [Promise teardown](https://github.com/MetaMask/snaps/blob/4b58101db85df539d202ee67104655ddf690c782/packages/snaps-execution-environments/src/common/utils.ts#L13-L47)

## Build and verify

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

## Test in Flask

1. Use a separate browser profile with only the MetaMask Flask extension and an unfunded test account. Add or select Genesis L1 with chain ID `29`, using the [configured RPC URLs](ARCHITECTURE.md#registry-configuration). [Install MetaMask Flask](https://docs.metamask.com/snaps/get-started/install-flask/)
2. Open `http://127.0.0.1:8080/` and select **Install local Snap**. Review the two requested permissions. The local Snap ID is `local:http://127.0.0.1:8080`. Remove the existing local installation before retesting a rebuilt copy at the same version. [Connect to a Snap](https://docs.metamask.com/snaps/how-to/connect-to-a-snap/)
3. In Brave, open `brave://extensions`, enable Developer mode and inspect Flask's `offscreen.html` view for process logs. Filter the console for `[Helyx Flask]`. Record the Brave and Flask extension versions. [Debug a Snap](https://docs.metamask.com/snaps/how-to/debug-a-snap/)
4. In the native send recipient field on Genesis L1, paste a fresh synthetic name such as `prototype-m837.gl1`. Expect `direction: "forward"`, `chain: "target"` and `accepted: true`. Record the full sanitized probes summary, especially `fetchAbort`, `deadlineFixture`, `deadline` and `elapsedMs`. Expect `deadlineFixture: "pass"` when the invocation has time to complete the fixture.
5. In separate entries, try `prototype-m837.eth` on Genesis L1, a fresh `.gl1` name on Ethereum, and `0x0000000000000000000000000000000000000001` on Genesis L1. Expect no Snap dispatch in those three cases on the inspected send path. A literal address can still appear through Flask's usual address validation. Use fresh synthetic labels for repeat checks to avoid the extension's domain cache. Stop at the recipient screen.
6. If DevTools can throttle requests from the actual Snap execution context, apply latency above five seconds and paste another fresh `.gl1` name. Verify that the invocation logs a single `deadline: "expired"` summary near five seconds. After restoring the connection, check for no follow-up RPC stages or additional summaries for that invocation. Use the Network panel to distinguish request cancellation from a request finishing late. If throttling affects only the page or the recipient UI, record that transport cancellation under a real stall remains untested.
7. Stop the installer with Ctrl+C.

## Interpret the evidence

- Probe calls use only fixed diagnostic fixtures. RPCs receive no entered names or addresses. Dispatch logs contain only chain category, direction and acceptance. Probe summaries contain only fixed endpoint labels, status codes and elapsed time.
- Both endpoints first receive `eth_chainId`. After a matching result, the prototype reads the deployment header and tests EIP-1898 `eth_getCode` and `eth_call` against the deployment block, its predeployment parent and an unknown hash. The call fixture is `reverseResolve` with the zero address. The expected change across blocks helps detect a provider silently reading latest. An unknown hash tests rejection. A controlled noncanonical hash is still needed to verify enforcement of `requireCanonical` on a known orphan. [EIP-1898](https://eips.ethereum.org/EIPS/eip-1898)
- A passing `chainId` also confirms that the HTTPS request and bounded streaming read worked. `fetch-failed` alone cannot distinguish CORS, DNS, TLS or other fetch failures. Inspect browser network diagnostics for the cause. Streaming is required for this probe and an unavailable reader is recorded as `stream-unavailable`.
- The prototype uses a five-second shared deadline for up to 17 fetch attempts per invocation, including the cancellation probe. It caps response bodies at 2 KiB for chain ID and call results, or 64 KiB for headers and runtime code. These are diagnostic values. Automated tests cover stalled fetches and body reads, including an unavailable controller and a reader cancellation that never settles.
- For `fetchAbort`, `reason-matched` means the original cancellation reason reached the caller, and `abort-error` means the fetch rejected with that standard name. `other-rejection` is inconclusive. `fulfilled` means the request delivered a response despite the abort attempt. `pending` means no probe result was accepted before the summary, and `unsupported` means the controller was missing. No raw exception data is logged.
- The four revised Brave/Flask runs confirmed forward dispatch, HTTPS and streamed RPC reads, historical checks, abort reason propagation, and synthetic deadline enforcement. A controlled transport stall, native reverse dispatch, and orphan-block canonicality remain open. Production budgets still require measurements. [Execution environment](https://docs.metamask.com/snaps/learn/about-snaps/execution-environment/)

A live run of the revised probe in Node reported `reason-matched` and `deadlineFixture: "pass"`. The overall deadline expired at 5,005 ms while FirstTensor still had a historical call pending. This is separate from the Brave/Flask observation above.
