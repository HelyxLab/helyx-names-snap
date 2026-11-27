# Roadmap

1. **Complete.** Initial documentation and TypeScript project setup.
2. **M8.3 complete.** The local TypeScript compatibility prototype was validated in Brave and MetaMask Flask on November 27, 2026. [Validation record](docs/FLASK_PROTOTYPE.md#m83-completion-evidence)
3. **M8.3 verified scope.** Forward dispatch and negative chain and TLD filtering passed. Native reverse dispatch remains unverified. Keep same-block forward verification mandatory for any reverse result.
4. **M8.3 verified scope.** Both RPCs passed historical EIP-1898 and runtime digest checks. Sandbox encoding, SHA-256, abort reason propagation and synthetic late-result suppression passed. Underlying transport cancellation and canonicality enforcement on a known orphan block remain unverified.
5. **M8.4 implementation complete.** M8.4.1 and M8.4.2 passed their Flask retests in 4,040 ms and 4,020 ms. M8.4.3 implemented the network-independent ABI codec. M8.4.4 and M8.4.5 implement verified forward and reverse resolution with independent pinned runtime checks, two-provider agreement, and the final canonical recheck. Reverse lookups verify the forward mapping in the same invocation and at the same block. [Architecture](docs/ARCHITECTURE.md#verified-registry-resolution) · [Test plan](docs/TEST_PLAN.md)
6. **M8.4.6 implemented.** `onNameLookup` returns SDK 13.0.0 responses for verified results and `null` otherwise. Automated integration checks cover both directions.
7. **M8.4.7 complete.** Reviewed the implementation, integrated the supplied icon, and recorded the November 27, 2026 forward Flask validation, cache test, and fail-closed recovery. Native reverse dispatch, transport cancellation under a real stall, orphan-block canonicality, and provider independence remain open. [Manual evidence](docs/FLASK_PROTOTYPE.md#m847-manual-brave-and-flask-validation) · [Review and tests](docs/TEST_PLAN.md#m847-implementation-review)
8. **M8.4.8 complete.** Functional demonstration validated the installed Snap, identity, permissions, three native forward lookups and an unresolved name. Five screenshots retained. No transactions signed or submitted. [Demonstration evidence](docs/FLASK_PROTOTYPE.md#m848-functional-demonstration)
9. **Partially verified.** Read-only Node smoke tests passed for both lookup directions against the deployed registry and both providers. Broader mainnet and wallet validation remains pending.
10. **Pending.** Test installation and native lookup privately with the existing Helyx Names frontend.
11. **Pending.** Review security, dependencies and submission readiness.
12. **Pending.** Make the repository public and publish the reviewed bundle to npm.
13. **Pending.** Submit the exact npm version to MetaMask for allowlisting and complete review.
14. **Pending.** Test installation and both lookup flows in the standard MetaMask extension after allowlisting.
15. **Pending.** Integrate the approved version publicly with the existing Helyx Names frontend.
16. **Pending.** Publish official releases, installation and support documentation, release backups and an announcement.

Use the [test plan](docs/TEST_PLAN.md) for the Flask and mainnet evidence and the [approval checklist](docs/APPROVAL_CHECKLIST.md) for submission and release.
