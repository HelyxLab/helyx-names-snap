# Functional Demonstration

Version: 0.1.0.

## Environment

- Genesis L1 mainnet (eip155:29).
- Brave with MetaMask Flask.
- Isolated development profiles and unfunded test accounts.
- Private Helyx Names frontend integration.
- Local Snap installation.
- No transaction signing or submission.

## Evidence

Functional demonstrations conducted on November 27 and 29, 2026,
cover native forward and reverse name resolution in MetaMask Flask.

The evidence consists of ten screenshots and two video recordings,
with both original recordings and converted MP4 copies preserved.

### Screenshots

| File | Evidence |
| --- | --- |
| 01-snap-management.png | Snap identity and management |
| 02-forward-helyx.png | Successful forward lookup of helyx.gl1 |
| 03-forward-lucas.png | Successful forward lookup of lucas.gl1 |
| 04-forward-helyxlab.png | Successful forward lookup of helyxlab.gl1 |
| 05-unresolved-name.png | Unregistered name |
| 06-reverse-address-input.png | EVM address entered as recipient |
| 07-reverse-recipient-review.png | Clickable recipient address |
| 08-reverse-name-details.png | Native address details dialog |
| 09-reverse-helyx-suggestion.png | Reverse lookup attributed to Helyx Names |
| 10-reverse-no-primary.png | Address without a Primary Name |

### Forward resolution video

File: helyx-names-snap-demo-0.1.0.mp4

| Approximate timestamp | Evidence |
| --- | --- |
| 00:08 | Connection request |
| 00:14 | Installation completed |
| 00:26 | Snap identity, version and permissions |
| 00:34 | Snap management |
| 00:54 | helyx.gl1 resolved |
| 01:10 | lucas.gl1 resolved |
| 01:24 | helyxlab.gl1 resolved |
| 01:36 | helyx-test-27112026.gl1 unresolved |
| 01:43 | Return to wallet home |

### Reverse resolution video

File: helyx-names-snap-reverse-demo-0.1.0.mp4

The recording demonstrates native reverse name resolution
through the MetaMask address details dialog.

The EVM address associated with helyx.gl1 produces the
following native suggestion:

- Maybe: helyx.gl1
- Proposed by Helyx Names

The recording also demonstrates the selection of the suggested
name and its subsequent appearance in the MetaMask contact list.

A separate screenshot documents the negative reverse lookup
for an address without a Primary Name.

No transaction was signed or submitted.

## Video properties

| Property | Forward demonstration | Reverse demonstration |
| --- | --- | --- |
| Duration | Approximately 104 seconds | Approximately 54 seconds |
| Resolution | 1850 x 1046 | 1860 x 1052 |
| Original format | WebM | WebM |
| Converted format | MP4 (H.264) | MP4 (H.264) |
| Audio | None | None |

- Original recordings preserved without modification.
- Converted videos passed complete decoding validation.
- Visual review performed on sampled frames.

## Mainnet validation

Additional read-only mainnet smoke tests completed successfully
on November 29, 2026.

| Test | Result |
| --- | --- |
| Forward lookup: registered name | PASS |
| Forward lookup: unregistered name | PASS |
| Reverse lookup: Primary Name | PASS |
| Reverse lookup: no Primary Name | PASS |

All four tests passed using live Genesis L1 RPC endpoints.

## Scope and limitations

The demonstrations confirm native forward and reverse name
resolution in MetaMask Flask, including the attribution of
resolved names and addresses to Helyx Names.

The private frontend installation flow and native contact
integration were also demonstrated.

The demonstrations do not establish standard MetaMask
compatibility, mobile compatibility, allowlisting or
official approval.

Media files are retained separately from the source repository
and excluded from the npm package.

## Evidence integrity

All fourteen evidence files passed SHA-256 verification.

SHA-256 checksums:

    a94867b585e5be4c1c21e01a293852b9b78983a8f88d46eaaf75157913ca74e8  helyx-names-snap-demo-0.1.0.mp4
    29948e55c2ad76e4c2f20cefd24465564162991306b5789112278e8df236650e  helyx-names-snap-reverse-demo-0.1.0.mp4
    b641fe0b70a572fcc5d7c4cab626d420978dadc4ceda5466b0187c2635734ed8  helyx-names-snap-demo-original.webm
    37ba06f2e1f307f8aa470788ee2447967bc2b49db4603938d9a18423c22f5f9f  helyx-names-snap-reverse-demo-original.webm
    d1a6a05d3082e97f46b6e79860d8f712b2fac79c0d51921d04b639334f4a2014  screenshots/01-snap-management.png
    ec096a8fd5e2d896c91d9c2b647255016dc894c5aeeb3ffa4f96961a41a1636c  screenshots/02-forward-helyx.png
    c21d975a7cca77da62e7c58a13fb22dbf54e8f7f78e4b3392ea45e6b1c4218b4  screenshots/03-forward-lucas.png
    618fe99d6b72aee1d22b587801971f9ce392a5c4f7b9283d98c30637d6cdb2bb  screenshots/04-forward-helyxlab.png
    677a636992bd7fbb0d1105e056c582cb413430f3adfcdf78e488aa8bb45d16f7  screenshots/05-unresolved-name.png
    42c2aead536d946f903a81f84256c1642b654911c1fa77ad97b3a753283c41c3  screenshots/06-reverse-address-input.png
    93a7d5b9cd01ce7b21abc6ce6f66295aaa65247cb68d23f900f5af2d8c1c0669  screenshots/07-reverse-recipient-review.png
    9d989b1df0ffaebcb706788aa391237ef56b5d55832cfad54f07260882802fbb  screenshots/08-reverse-name-details.png
    b391a113464bffecf470abdd956aa43dc64cbb2006375f49fc095fd71aca13cd  screenshots/09-reverse-helyx-suggestion.png
    02b6461cc12612de50f589fe02db5bb9987f17a81bee56719338cec98d1382bc  screenshots/10-reverse-no-primary.png

See also:

- [Flask validation](FLASK_PROTOTYPE.md)
- [Release security review](RELEASE_SECURITY_REVIEW.md)
- [Approval checklist](APPROVAL_CHECKLIST.md)
