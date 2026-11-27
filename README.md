# Helyx Names Snap

**Status: Local Flask compatibility prototype.** Helyx Names is an independent, MIT-licensed naming service deployed on Genesis L1 mainnet. Version `0.1.0` of this TypeScript project exposes a diagnostic `onNameLookup` for `eip155:29` and always returns `null`. See [manual Flask validation](docs/FLASK_PROTOTYPE.md).

The planned Snap will read the existing GL1Names 5.1 registry using two fixed HTTPS RPC endpoints. Both must agree at a recent common canonical block, and reverse results must resolve back to the queried address at that block. A failed check yields no recipient. Each operator can see lookup inputs and connection metadata. See [Architecture](docs/ARCHITECTURE.md) and [Privacy](docs/PRIVACY.md).

M8.3 Flask compatibility validation is complete within the scope recorded in the prototype guide. M8.4 production resolver work, recent mainnet verification, npm publication and MetaMask review are pending. Standard MetaMask extension installation depends on allowlisting. Mobile compatibility is unverified.

- [Production Helyx Names website](https://helyxnames.helyxlab.workers.dev)
- [Existing Helyx Names source at v1.0.0](https://github.com/HelyxLab/helyx-names/tree/131e318)
- [Planned Snap repository](https://github.com/HelyxLab/helyx-names-snap)

## Project documents

- [Roadmap](ROADMAP.md) and [repository instructions](AGENTS.md)
- [Architecture](docs/ARCHITECTURE.md) and [threat model](docs/THREAT_MODEL.md)
- [Test plan](docs/TEST_PLAN.md) and [approval checklist](docs/APPROVAL_CHECKLIST.md)
- [Security reporting](SECURITY.md), [privacy](docs/PRIVACY.md) and [MIT license](LICENSE)
