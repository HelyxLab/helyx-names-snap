<p align="center">
  <img src="images/helyx-names-icon.svg" alt="Helyx Names" width="80">
</p>

<h1 align="center">Helyx Names Snap</h1>

<p align="center">
  Verified .gl1 name resolution for MetaMask.
</p>

<p align="center">
  <a href="https://helyxnames.helyxlab.workers.dev">Website</a> ·
  <a href="https://www.npmjs.com/package/helyx-names-snap/v/0.1.0">npm</a> ·
  <a href="docs/DEMONSTRATION.md">Demonstration</a>
</p>

Helyx Names Snap brings `.gl1` names to MetaMask on Genesis L1, connecting human-readable names with blockchain addresses through native name resolution.

An independent, open-source project by Helyx.

## Name resolution

- Forward resolution from a `.gl1` name to an address.
- Reverse resolution from an address to its primary name.
- Verification across two independently operated RPC endpoints at a recent common canonical block.
- Reverse results verified through same-block forward resolution.

The Snap reads the GL1Names 5.1 registry on Genesis L1 mainnet (`eip155:29`). It is read-only and does not sign or submit transactions.

When verification fails, the Snap returns no result. MetaMask may reuse previously cached forward results.

<p align="center">
  <img src="docs/media/readme-forward-resolution.png" alt="Forward .gl1 resolution in MetaMask Flask" width="300">
  <img src="docs/media/readme-reverse-resolution.png" alt="Reverse .gl1 resolution in MetaMask Flask" width="300">
</p>

<p align="center">
  <sub>Forward and reverse resolution with version 0.1.0 in MetaMask Flask.</sub>
</p>

## Availability

Version `0.1.0` is published on npm and has been validated in MetaMask Flask.

The Snap has been submitted for MetaMask allowlisting and is awaiting review. Installation in the standard MetaMask extension depends on allowlisting. Mobile compatibility remains unverified.

## Validation

Release validation passed 169 automated tests and four live mainnet smoke tests. The published npm package was successfully installed in MetaMask Flask, where native forward and reverse lookup passed positive and negative cases.

See the [demonstration](docs/DEMONSTRATION.md) and [release security review](docs/RELEASE_SECURITY_REVIEW.md) for evidence, findings and known limitations.

## Privacy

The Snap sends lookup requests directly to both configured RPC endpoints. Each provider can see lookup inputs and connection metadata.

The Snap keeps no persistent recipient cache and emits no lookup logs or application telemetry. MetaMask manages its own cache and logging.

See the [privacy documentation](docs/PRIVACY.md) for details.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Threat model](docs/THREAT_MODEL.md)
- [Test plan](docs/TEST_PLAN.md)
- [Roadmap](ROADMAP.md)
- [Support](docs/SUPPORT.md)

The Snap builds on the [Helyx Names v1.0.0 source](https://github.com/HelyxLab/helyx-names/tree/131e318).

## Security

Please report vulnerabilities responsibly through our [security policy](SECURITY.md).

## License

Released under the [MIT License](LICENSE).
