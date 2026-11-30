# Repository instructions

Keep implementation, validation and release readiness aligned with the [roadmap](ROADMAP.md).

## Engineering principles

Prioritize correctness, security, simplicity and maintainability. Prefer small, focused changes supported by reproducible evidence. Avoid speculative features, premature abstractions and unnecessary dependencies.

Maintain a coherent identity across the software, documentation, repository structure, visual presentation and public communication. Use clear, concise technical English. Preserve historical evidence without carrying temporary planning identifiers into public-facing documentation.

Respect the authorized task scope. Do not publish, deploy, push changes, submit new releases or modify other repositories without explicit authorization. Do not introduce paid services or use paid resources without approval.

## Project boundaries

Treat the sibling `helyx-names` checkout as read-only reference material. Use the public source at `v1.0.0` (`131e318`) as the baseline. Preserve applicable copyright and MIT notices and record the original paths and revision when porting code. Avoid wallet profiles, credentials and private deployment files.

Keep the TypeScript Snap read-only and limited to native `.gl1` lookup on `eip155:29`. Request only `endowment:name-lookup` and `endowment:network-access`. Use the existing registry and the two configured RPCs. This project excludes new contracts, backends, databases, tokens, paid service dependencies, keys, entropy, signing, transaction submission and account management. Keep dependencies minimal. Use the existing Helyx Names website for the planned integration, with no React or additional production frontend.

## Resolver integrity

Preserve the validated Flask runtime behavior and repeat relevant checks after material changes. Require both providers to agree on checked values at one recent common canonical block. Keep bytecode and calls pinned with EIP-1898, verify reverse results with same-block forward resolution, and reject invalid or unavailable evidence within bounded time and memory. Keep resolved recipients out of persistent storage and lookup data out of logs and telemetry.

## Validation and documentation

Use official MetaMask documentation for platform requirements. Record test and review evidence before changing pending claims. Keep the [architecture](docs/ARCHITECTURE.md), [test plan](docs/TEST_PLAN.md) and [approval checklist](docs/APPROVAL_CHECKLIST.md) aligned.

Preserve the integrity of published artifacts and recorded release evidence. Do not rebuild or republish an existing release as part of documentation-only work. Distinguish verified results from pending validation and external approval.
