# Repository instructions

The functional Snap and its private Flask integration are implemented. Keep implementation, validation and release readiness aligned with the roadmap. Follow the current task scope for Git operations, publishing, deployment and changes to other repositories.

Treat the sibling `helyx-names` checkout as read-only reference material. Use the public source at `v1.0.0` (`131e318`) as the baseline. Preserve applicable copyright and MIT notices and record the original paths and revision when porting code. Avoid wallet profiles, credentials and private deployment files.

Keep the TypeScript Snap read-only and limited to native `.gl1` lookup on `eip155:29`. Request only `endowment:name-lookup` and `endowment:network-access`. Use the existing registry and the two configured RPCs. This project excludes new contracts, backends, databases, tokens, paid service dependencies, keys, entropy, signing, transaction submission and account management. Keep dependencies minimal. Use the existing Helyx Names website for the planned integration, with no React or additional production frontend.

Preserve the validated Flask runtime behavior and repeat relevant checks after material changes. Require both providers to agree on checked values at one recent common canonical block. Keep bytecode and calls pinned with EIP-1898, verify reverse results with same-block forward resolution, and reject invalid or unavailable evidence within bounded time and memory. Keep resolved recipients out of persistent storage and lookup data out of logs and telemetry.

Use official MetaMask documentation for platform requirements. Record test and review evidence before changing pending claims. Keep the [architecture](docs/ARCHITECTURE.md), [test plan](docs/TEST_PLAN.md) and [approval checklist](docs/APPROVAL_CHECKLIST.md) aligned.
