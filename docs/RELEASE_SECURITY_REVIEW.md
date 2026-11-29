# Release Security Review

Review date: 2026-11-29.

Candidate version: 0.1.0.

Status: Pending final independent review and publication authorization.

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

The following dispositions are proposed for independent review.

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

Retaining the pinned toolchain is a proposed release decision,
subject to final independent review.

## Residual limitations

- RPC infrastructure independence has not been independently established.
- RPC retention and sharing practices remain unverified.
- Colluding RPC providers remain a trust-model limitation.
- Native reverse lookup dispatch in MetaMask remains unverified.
- Underlying transport cancellation during a real stall remains unverified.
- Canonicality rejection of a known orphan block remains unverified.
- External documentation and provider attribution require final verification.
- Acceptance of residual scanner findings by MetaMask is not guaranteed.

## Release gates

- Independent incremental security review.
- Verification against current MetaMask approval requirements.
- Final package contents and integrity verification.
- Review of residual dependency and scanner findings.
- Verification of submission documentation and evidence.
- Explicit publication authorization.

This report is an internal technical assessment, not an external
security certification or MetaMask approval.
