# Helyx Names Snap

**Status: Published on npm; validated in MetaMask Flask; pending MetaMask allowlisting.** Helyx Names is an independent, MIT-licensed naming service deployed on Genesis L1 mainnet. Version `0.1.0` connects verified forward and reverse resolution to MetaMask's `onNameLookup` on `eip155:29`. [Functional demonstration](docs/DEMONSTRATION.md)

The Snap reads the GL1Names 5.1 registry using two fixed HTTPS RPC endpoints. Both must agree at a recent common canonical block, and reverse results must resolve back to the queried address at that block. A failed check yields no result from Helyx Names. MetaMask's forward cache can reuse earlier results. Each RPC operator can see lookup inputs and connection metadata. [Architecture](docs/ARCHITECTURE.md) · [Privacy](docs/PRIVACY.md)

All 169 automated tests and four live mainnet smoke tests passed. The published npm package was installed using Snap Install Tester in MetaMask Flask, and native forward and reverse lookup passed positive and negative cases. MetaMask review and allowlisting are pending. Standard MetaMask extension installation depends on allowlisting. Mobile compatibility is unverified.

- [npm package (0.1.0)](https://www.npmjs.com/package/helyx-names-snap/v/0.1.0)
- [Production Helyx Names website](https://helyxnames.helyxlab.workers.dev)
- [Existing Helyx Names source at v1.0.0](https://github.com/HelyxLab/helyx-names/tree/131e318)
- [Helyx Names Snap repository](https://github.com/HelyxLab/helyx-names-snap)

## Project documents

- [Roadmap](ROADMAP.md) and [repository instructions](AGENTS.md)
- [Architecture](docs/ARCHITECTURE.md) and [threat model](docs/THREAT_MODEL.md)
- [Test plan](docs/TEST_PLAN.md) and [approval checklist](docs/APPROVAL_CHECKLIST.md)
- [Release security review](docs/RELEASE_SECURITY_REVIEW.md)
- [Support and frequently asked questions](docs/SUPPORT.md)
- [Functional demonstration](docs/DEMONSTRATION.md)
- [Security reporting](SECURITY.md), [privacy](docs/PRIVACY.md) and [MIT license](LICENSE)
