# Roadmap

Helyx Names Snap extends the Helyx Names naming service to MetaMask, with an emphasis on verified resolution, minimal permissions and reliable integration.

## Current release

Version `0.1.0` is published on npm, validated in MetaMask Flask and submitted for MetaMask allowlisting.

The current release provides:

- Native forward and reverse `.gl1` name resolution on Genesis L1.
- Verification across two independently operated RPC endpoints.
- Registry runtime verification and common-block consistency checks.
- Same-block forward verification of reverse results.
- Read-only operation with minimal permissions.

Release validation passed 169 automated tests and four live mainnet smoke tests. Native name resolution and contact integration were demonstrated using MetaMask Flask.

[Published package](https://www.npmjs.com/package/helyx-names-snap/v/0.1.0) · [Demonstration](docs/DEMONSTRATION.md) · [Security review](docs/RELEASE_SECURITY_REVIEW.md)

## MetaMask review

The published Snap is awaiting MetaMask allowlisting.

- Address reviewer feedback and any required changes.
- Confirm allowlisting of the reviewed version.
- Validate installation and permissions in standard desktop MetaMask.
- Verify native forward and reverse resolution.

Allowlisting does not imply endorsement or partnership with MetaMask or Consensys.

## Website integration

Integration with the Helyx Names website has been implemented privately and partially validated in MetaMask Flask.

The recorded integration checkpoint passed 460 frontend tests. Installation, connection status, recovery, same-origin request coordination and native forward lookup were manually validated.

Public integration remains deferred until allowlisting and standard extension validation.

- Complete outstanding integration checks.
- Validate installation and connection recovery.
- Integrate the reviewed Snap into the Helyx Names website.
- Verify the public integration without modifying registry contracts.
- Prepare release documentation and publish the authorized announcement.

[Integration record](https://github.com/HelyxLab/helyx-names/blob/9b9b66f6ac93ecdb17e1c1c3478ee6681895c7b4/SNAP_INTEGRATION.md)

## Remaining validation

- Transport cancellation during a real RPC stall.
- Canonicality enforcement against a known orphan block.
- Further assessment of shared RPC infrastructure and correlated failures, where feasible.
- RPC data retention and sharing practices.
- Standard MetaMask compatibility.
- Mobile compatibility.
- External acceptance of residual scanner findings.

Verified resolution and existing security requirements remain fundamental to the project. Compatibility must not come at the expense of these guarantees.

## Project records

- [Architecture](docs/ARCHITECTURE.md)
- [Test plan](docs/TEST_PLAN.md)
- [Flask validation history](docs/FLASK_PROTOTYPE.md)
- [Release security review](docs/RELEASE_SECURITY_REVIEW.md)
- [Approval checklist](docs/APPROVAL_CHECKLIST.md)
