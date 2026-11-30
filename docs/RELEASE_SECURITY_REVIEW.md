# Release security review

Review date: 2026-11-29.

Candidate version: 0.1.0.

The independent security review, npm publication and published-package Flask validation are complete. Version `0.1.0` was submitted for MetaMask allowlisting on November 29, 2026 (Brazil local date). MetaMask review and allowlisting remain pending.

This record preserves the original review decisions and subsequent release evidence.

## Final independent review

Reviewed candidate:
`58415c3ee9a056f88d54dcc4201fa9820cf508c0`

| Decision | Verdict |
| --- | --- |
| Code and security readiness | PASS |
| Readiness to authorize npm publication | PASS WITH CONDITIONS |
| Readiness to submit for MetaMask allowlisting | FAIL - prerequisites pending |

No new exploitable weakness or resolver defect was confirmed.
No resolver, permission or dependency changes were recommended.

The submission verdict at the time of the independent review reflected outstanding publication and
operational prerequisites rather than a confirmed code defect. The original
verdicts above are preserved; subsequent release evidence is recorded below.

The independent review verified all nine production TypeScript
files against identical emitted JavaScript and confirmed the
audited bundle integrity.

All 169 offline tests passed. TypeScript no-emit checking,
official manifest validation, SES evaluation, archive verification
and whitespace checks passed.

Existing build, scanner and dependency audit evidence was reviewed.
No fresh production build, dependency installation, Snapper scan
or live mainnet exercise was performed during the independent review.

## Verification summary

- Baseline revision: e8703d4.
- Automated tests: 169 passed.
- TypeScript type checking: passed.
- Snap build and evaluation: passed.
- Production dependencies: none declared.
- Production dependency audit: zero reported vulnerabilities.
- Dependency manifests and lockfile: unchanged.
- Audited production bundle SHA-256:

  `6d0eaeae205c559b05ca7fdc2e02b615587d872a65f14a8e88be5f98771e6ffb`

## Snapper results

Tool version: 0.19.1.

| Category | Initial | Final |
| --- | ---: | ---: |
| ESLint | 114 | 18 |
| Potential hardcoded secrets | 4 | 3 |
| Console logging | 1 | 0 |
| Explicit TypeScript strict settings | 1 | 0 |
| Dependency findings | 33 | 33 |
| Total | 153 | 54 |

The standard scan decreased from 119 to 21 findings.
The complementary scan decreased from 34 to 33 findings.

The reduction reflects type annotations, documentation improvements,
explicit compiler settings and diagnostic separation. It does not
represent an equivalent reduction in exploitable vulnerabilities.

The standalone compatibility diagnostics were moved to
`tests/diagnostics/probes.ts`. Their implementation was preserved,
apart from import paths. They remain covered by automated tests.

The final standard scan reported nine processed files and did not
report findings from the relocated diagnostic source. Its original
findings remain part of the historical review evidence. The lower
finding count must not be interpreted as equivalent test-source coverage.

## Remaining source findings

The following dispositions were accepted by the final
independent review:

- 18 ESLint findings: retained implementation justified.
- 3 potential hardcoded secrets: confirmed false positives.
- 33 development dependency findings: retained toolchain accepted,
  with residual development and build-time risks acknowledged.

MetaMask reviewer acceptance remains pending.

| Location | Scanner risk | Finding | Disposition |
| --- | ---: | --- | --- |
| `src/common-block.ts:15` | 1 | Property code should be declared as a class property. | Retain TypeScript parameter property and audited output. |
| `src/common-block.ts:76` | 1 | Functions that return promises must be async. | Preserve direct promise forwarding and execution semantics. |
| `src/common-block.ts:86` | 1 | Functions that return promises must be async. | Preserve direct promise forwarding and execution semantics. |
| `src/forward-resolver.ts:18` | 1 | Functions that return promises must be async. | Preserve direct promise forwarding and execution semantics. |
| `src/registry-runtime.ts:10` | 1 | Property code should be declared as a class property. | Retain TypeScript parameter property and audited output. |
| `src/rpc.ts:16` | 1 | Type Property name `eth_chainId` must match one of the following formats: camelCase | Preserve standardized Ethereum JSON-RPC method names. |
| `src/rpc.ts:17` | 1 | Type Property name `eth_getBlockByNumber` must match one of the following formats: camelCase | Preserve standardized Ethereum JSON-RPC method names. |
| `src/rpc.ts:18` | 1 | Type Property name `eth_getCode` must match one of the following formats: camelCase | Preserve standardized Ethereum JSON-RPC method names. |
| `src/rpc.ts:19` | 1 | Type Property name `eth_call` must match one of the following formats: camelCase | Preserve standardized Ethereum JSON-RPC method names. |
| `src/rpc.ts:29` | 1 | Property code should be declared as a class property. | Retain TypeScript parameter property and audited output. |
| `src/rpc.ts:106` | 1 | Object Literal Property name `eth_chainId` must match one of the following formats: camelCase, PascalCase, UPPER_CASE | Preserve standardized Ethereum JSON-RPC method names. |
| `src/rpc.ts:113` | 1 | Object Literal Property name `eth_getBlockByNumber` must match one of the following formats: camelCase, PascalCase, UPPER_CASE | Preserve standardized Ethereum JSON-RPC method names. |
| `src/rpc.ts:129` | 1 | Object Literal Property name `eth_getCode` must match one of the following formats: camelCase, PascalCase, UPPER_CASE | Preserve standardized Ethereum JSON-RPC method names. |
| `src/rpc.ts:130` | 1 | Object Literal Property name `eth_call` must match one of the following formats: camelCase, PascalCase, UPPER_CASE | Preserve standardized Ethereum JSON-RPC method names. |
| `src/rpc.ts:143` | 1 | Functions that return promises must be async. | Preserve direct promise forwarding and execution semantics. |
| `src/rpc.ts:160` | 1 | Functions that return promises must be async. | Preserve direct promise forwarding and execution semantics. |
| `src/verified-registry.ts:60` | 1 | Functions that return promises must be async. | Preserve direct promise forwarding and execution semantics. |
| `src/verified-registry.ts:61` | 1 | Functions that return promises must be async. | Preserve direct promise forwarding and execution semantics. |
| `src/registry-runtime.ts:5` | 3 | Potential hardcoded secret detected: "627881a492bcfc5fbdaa06451ddd4850d1a0901dc39d19222ca9e3527c628f4d" | False positive: public registry runtime digest. |
| `src/rpc.ts:74` | 3 | Potential hardcoded secret detected: "requireCanonical" | False positive: EIP-1898 protocol property. |
| `src/rpc.ts:212` | 3 | Potential hardcoded secret detected: "application/json" | False positive: HTTP media type. |

## Complementary detector coverage

Eight project-level detectors were invoked separately because
the standard scanner did not process the required project JSON files.

No exceptions were captured by the complementary runner.

OriginValidation skipped the project because its project detection
did not recognize the TypeScript Snap configuration.

This is not a successful dynamic origin validation test.
The current Snap exposes only onNameLookup and does not expose
a custom dapp RPC entry point. Applicability was reviewed manually.

## Development dependency findings

The full npm audit reports 33 affected package names:
10 low and 23 moderate, with no high or critical findings.

All 512 non-root lockfile entries are marked as development-only.
The affected package set matches the Snapper dependency findings.

These findings are not dismissed as false positives.
Development and build-time supply-chain risk remains.

| Package | Severity | Scope |
| --- | --- | --- |
| `@ethersproject/abi` | low | Development |
| `@ethersproject/abstract-provider` | low | Development |
| `@ethersproject/abstract-signer` | low | Development |
| `@ethersproject/hash` | low | Development |
| `@ethersproject/signing-key` | low | Development |
| `@ethersproject/transactions` | low | Development |
| `@metamask/approval-controller` | moderate | Development |
| `@metamask/base-controller` | moderate | Development |
| `@metamask/controller-utils` | moderate | Development |
| `@metamask/ethjs-unit` | moderate | Development |
| `@metamask/json-rpc-engine` | moderate | Development |
| `@metamask/json-rpc-middleware-stream` | moderate | Development |
| `@metamask/key-tree` | moderate | Development |
| `@metamask/messenger` | moderate | Development |
| `@metamask/number-to-bn` | moderate | Development |
| `@metamask/permission-controller` | moderate | Development |
| `@metamask/providers` | moderate | Development |
| `@metamask/rpc-errors` | moderate | Development |
| `@metamask/snaps-cli` | moderate | Development |
| `@metamask/snaps-registry` | moderate | Development |
| `@metamask/snaps-rpc-methods` | moderate | Development |
| `@metamask/snaps-sdk` | moderate | Development |
| `@metamask/snaps-utils` | moderate | Development |
| `@metamask/snaps-webpack-plugin` | moderate | Development |
| `@metamask/utils` | moderate | Development |
| `bn.js` | moderate | Development |
| `browserify-sign` | low | Development |
| `create-ecdh` | low | Development |
| `crypto-browserify` | low | Development |
| `elliptic` | low | Development |
| `fork-ts-checker-webpack-plugin` | moderate | Development |
| `minimatch` | moderate | Development |
| `uuid` | moderate | Development |

### Root advisories

- bn.js: GHSA-378v-28hj-76wf.
- elliptic: GHSA-848j-6mx2-7j84.
- minimatch: GHSA-g3hv-75wg-m249.
- uuid: GHSA-w5hq-g745-h8pq.

The previous independent review found no affected dependency
code in the distributed resolver bundle.

An isolated npm audit fix trial without force reported the
same 33 findings and made no lockfile changes.

Forced remediation was not applied. Some proposed fixes would
downgrade the MetaMask CLI or SDK across major versions.

Retaining the pinned toolchain was accepted by the final
independent review for this release.

The independent review confirmed that the affected dependency
implementations are absent from the distributed resolver bundle.
The SDK import is type-only.

Build tooling can still influence the distributed artifact.
Development and supply-chain risks therefore remain relevant.

Continue monitoring upstream advisories without introducing
unreviewed dependency overrides or forced downgrades.

## Reviewed package integrity

The private review candidate contains six regular files:

- LICENSE
- README.md
- package.json
- snap.manifest.json
- dist/bundle.js
- images/helyx-names-icon.svg

| Integrity value | Verified result |
| --- | --- |
| Bundle SHA-256 | `6d0eaeae205c559b05ca7fdc2e02b615587d872a65f14a8e88be5f98771e6ffb` |
| Official Snap shasum | `VRpfG7Vl7nFxN26moSA8kjuSYiLTtvxnfyyMIzEqyvY=` |
| Review archive SHA-256 | `69288bc1ed69006b9511f7f672aa4433e3a38b8365603a200e5b019e33efa60a` |
| Review archive SHA-1 | `57e377386e2e73d208978f35219d97197f5551f6` |
| Review archive SRI | `sha512-zUrLbCE/rNT7lZfUrohyz7CEPHorqEMU9Z0BqJu5rKJodtPPtiFNJ7/e1QjRWrs7RZPzxpb92VERHzCFTmu7lA==` |

The raw bundle digest and official Snap checksum are distinct
integrity values.

The reviewed archive intentionally retains `private: true`.
It is preserved as review evidence, not as a publishable artifact.

A separate authorized publication step was required to prepare and verify
the final publishable archive. See the published package record below.

## Subsequent functional validation

Validation date: 2026-11-29.

Following the independent review, additional read-only mainnet
tests and native MetaMask Flask exercises were completed.

| Validation | Result |
| --- | --- |
| Mainnet forward lookup: registered name | PASS |
| Mainnet forward lookup: unregistered name | PASS |
| Mainnet reverse lookup: Primary Name | PASS |
| Mainnet reverse lookup: no Primary Name | PASS |
| Native Flask forward lookup | Demonstrated |
| Native Flask reverse name suggestion | Demonstrated |
| Native Flask negative reverse lookup | Demonstrated |
| Native contact integration | Demonstrated |
| Evidence SHA-256 verification | 14 of 14 passed |

The native address details dialog displayed the expected
`helyx.gl1` suggestion attributed to Helyx Names.

No transaction was signed or submitted.

The evidence is documented in
[Functional Demonstration](DEMONSTRATION.md).

These subsequent exercises do not constitute an independent
external security certification or official MetaMask approval.

<a name="published-package-record-m873-and-m874"></a>

## Published package record

Publication and validation date: November 29, 2026 (Brazil local date;
November 30 UTC).

- Package: [`helyx-names-snap@0.1.0`](https://www.npmjs.com/package/helyx-names-snap/v/0.1.0).
- Publisher: `helyxlab` (2FA enabled).
- Public source revision: `e562164f34135ed322ada0cbe17ac3ccb3cf12fb`.
- Audited implementation revision: `58415c3ee9a056f88d54dcc4201fa9820cf508c0`.
- The reviewed bundle, manifest, icon and license remained unchanged.
- The isolated publication copy removed `private: true` and converted
  relative README documentation links to absolute GitHub links.
  The development repository retains `private: true`.
- Six regular files; no declared production dependencies.
- No new build or dependency installation was needed for publication.

| Integrity value | Verified result |
| --- | --- |
| Published archive SHA-256 | `77f068180cbb9405279f90d0236f70b241ec0363b420e823a9d44ac858c145f4` |
| Published archive SHA-1 | `dbaee2cfa8566b148a1b97ced981dc1054fb73c0` |
| Published archive SRI | `sha512-7x7J2rRXDGDyPRp8iouteZVJKjb6axDRmAU/Ekkky/uPmYr3oB3LB8m6zXkrxMp9exr2YrM+F1rYaE1qK2z3Ew==` |
| Archive size | 6,706 bytes |
| Registry tarball SHA-256 comparison | PASS |

The registry tarball was downloaded and its SHA-256 matched the exact
archive authorized for publication. The published version was installed
using Snap Install Tester in MetaMask Flask. Identity, icon, version,
description, permissions and native positive and negative lookup cases
were demonstrated. All 20 archived evidence files passed SHA-256 checks.
See [Functional Demonstration](DEMONSTRATION.md).

This subsequent validation does not change the original independent
review verdicts or establish MetaMask approval. npm publication does not
establish compatibility with the standard extension.

## RPC and host trust boundaries

The independent review corroborated the public RPC endpoint
attributions and FirstTensor's published privacy policy.

Actual infrastructure independence, data retention and sharing
practices remain unverified.

Agreement between RPC providers does not eliminate the risk
of coordinated false responses or subsequent chain reorganizations.

MetaMask host-side caching and failed reverse lookup logging
are separate from the Snap's own storage and logging behavior.

## Residual limitations

- RPC infrastructure independence has not been independently established.
- RPC retention and sharing practices remain unverified.
- Colluding RPC providers remain a trust-model limitation.
- Native lookup in standard desktop MetaMask remains unverified.
- Mobile compatibility remains unverified.
- Published npm documentation rendering remains unverified.
- Underlying transport cancellation during a real stall remains unverified.
- Canonicality rejection of a known orphan block remains unverified.
- The review outcome and any additional requirements from MetaMask remain pending.
- Acceptance of residual scanner findings by MetaMask is not guaranteed.

## Release preparation record

The following checklist records the original release preparation state, including items not yet recorded as complete at that checkpoint. Unchecked items in this historical record do not imply that the submission has not occurred.

- [x] Independent incremental security review.
- [x] Independent review of residual dependency and scanner findings.
- [x] Official requirements and submission form reviewed.
- [x] Native forward and reverse validation in MetaMask Flask.
- [x] Local evidence integrity verification.
- [x] Confirm publisher access and package name eligibility.
- [x] Authorize public release of the exact reviewed source.
- [x] Prepare and verify the final publishable npm archive.
- [x] Obtain explicit npm publication authorization.
- [x] Verify published package contents and integrity.
- [x] Validate the published package in MetaMask Flask.
- [ ] Verify public documentation and support resources.
- [x] Activate and verify private vulnerability reporting.
- [ ] Reconfirm official submission requirements.
- [ ] Obtain explicit submission authorization.
- [ ] Obtain MetaMask reviewer acceptance and allowlisting.
- [ ] Validate the allowlisted release in standard desktop MetaMask.

## Current review status

- [x] Publish and validate version `0.1.0` in MetaMask Flask.
- [x] Submit the published version for MetaMask allowlisting.
- [ ] Obtain MetaMask reviewer acceptance and allowlisting.
- [ ] Validate the allowlisted version in standard desktop MetaMask.

See the [approval checklist](APPROVAL_CHECKLIST.md) for the current follow-up and historical submission requirements. The original verdicts, scanner findings and artifact integrity records above remain unchanged.

See also:

- [Approval checklist](APPROVAL_CHECKLIST.md)
- [Functional demonstration](DEMONSTRATION.md)
- [Threat model](THREAT_MODEL.md)
- [Privacy](PRIVACY.md)

This report documents internal technical assessments and an
independent incremental code review. It is not an accredited
external security certification or MetaMask approval.
