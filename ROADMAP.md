# Roadmap

1. **Complete.** Initial documentation and TypeScript project setup.
2. **M8.3 complete.** The local TypeScript compatibility prototype was validated in Brave and MetaMask Flask on November 27, 2026. [Validation record](docs/FLASK_PROTOTYPE.md#m83-completion-evidence)
3. **M8.3 verified scope.** Forward dispatch and negative chain and TLD filtering passed. Native reverse dispatch remains unverified. Keep same-block forward verification mandatory for any reverse result.
4. **M8.3 verified scope.** Both RPCs passed historical EIP-1898 and runtime digest checks. Sandbox encoding, SHA-256, abort reason propagation and synthetic late-result suppression passed. Underlying transport cancellation and canonicality enforcement on a known orphan block remain unverified.
5. **M8.4 prepared.** Implement the read-only resolver against the [architecture](docs/ARCHITECTURE.md) and [test plan](docs/TEST_PLAN.md). Require both configured RPCs to agree at a recent common canonical block, verify the runtime on both, pin reads using EIP-1898 with `requireCanonical: true`, and reject invalid, stale, inconsistent or unavailable evidence. Preserve strict validation, the shared deadline, response bounds and late-result suppression. Measure production limits and carry the open validation cases forward. Keep the chain, matcher and permissions as specified.
6. **Pending.** Wire the verified resolver to `onNameLookup` with the two planned permissions.
7. **Pending.** Run automated, adversarial and integration tests.
8. **Pending.** Validate the deployed registry and both providers using read-only mainnet requests.
9. **Pending.** Test installation and native lookup privately with the existing Helyx Names frontend.
10. **Pending.** Review security, dependencies and submission readiness.
11. **Pending.** Make the repository public and publish the reviewed bundle to npm.
12. **Pending.** Submit the exact npm version to MetaMask for allowlisting and complete review.
13. **Pending.** Test installation and both lookup flows in the standard MetaMask extension after allowlisting.
14. **Pending.** Integrate the approved version publicly with the existing Helyx Names frontend.
15. **Pending.** Publish official releases, installation and support documentation, release backups and an announcement.

Use the [test plan](docs/TEST_PLAN.md) for the Flask and mainnet evidence and the [approval checklist](docs/APPROVAL_CHECKLIST.md) for submission and release.
