# Roadmap

1. Initial documentation and project setup. Documentation is complete. Implementation setup is pending.
2. **Pending.** Build a minimal TypeScript prototype for the MetaMask Flask extension.
3. **Pending.** Confirm forward and reverse lookup dispatch on the custom chain `eip155:29`, including domain filtering.
4. **Pending.** Verify network access, runtime SHA-256, bounded response reads and lookup deadlines. Confirm both RPCs honor the required EIP-1898 block references. Complete steps 2–4 before building the full resolver.
5. **Pending.** Implement the read-only resolver that requires agreement between both RPCs.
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
