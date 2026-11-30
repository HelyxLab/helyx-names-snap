# Functional demonstration

Helyx Names Snap brings verified `.gl1` name resolution to the native MetaMask interface on Genesis L1.

These demonstrations show version `0.1.0` in MetaMask Flask using live mainnet data.

## Environment

- Genesis L1 mainnet (`eip155:29`).
- Brave with MetaMask Flask.
- Isolated development profiles and unfunded test accounts.
- Local and published npm installations.

The demonstrations were conducted on November 27 and 29, 2026. No transaction was signed or submitted.

## Installation and permissions

The published Snap was installed using Snap Install Tester.

MetaMask displays the Helyx Names identity, version and two requested permissions: name lookup and network access.

<details>
<summary>Installation and Snap management</summary>

![Installation and permissions](media/installation.png)

![Snap identity, version and permissions](media/snap-management.png)

</details>

## Forward resolution

Enter a registered `.gl1` name in the MetaMask recipient field.

For `helyx.gl1`, MetaMask displays the resolved address with the attribution **Address resolved via Helyx Names**.

An unregistered name produces no Helyx Names recipient.

<details>
<summary>Successful and unresolved name lookups</summary>

![Successful forward resolution](media/forward-resolution.png)

![Unregistered name](media/unresolved-name.png)

</details>

## Reverse resolution

Open the native MetaMask address details dialog and select the Nickname field.

For the demonstrated address with a valid Primary Name, MetaMask displays the suggestion `helyx.gl1` with the attribution **Proposed by Helyx Names**.

The suggested name can be saved through MetaMask's own contact interface.

An address without a Primary Name produces no Helyx Names suggestion.

<details>
<summary>Successful reverse lookup and absence of a Primary Name</summary>

![Successful reverse resolution](media/reverse-resolution.png)

![Address without a Primary Name](media/no-primary-name.png)

</details>

## Demonstration videos

Watch Helyx Names Snap in action:

- [Forward resolution](https://youtu.be/yarsdXaCEKo) — 1 min 44 sec.
- [Reverse resolution](https://youtu.be/hApljicp8ro) — 54 sec.

The recordings demonstrate the local Snap and the private Helyx Names website integration. The screenshots above document the published npm package.

Both videos are available on YouTube. The original recordings and converted MP4 files are preserved in the evidence archive.

## Validation

On November 29, 2026, all four read-only mainnet smoke tests passed.

| Lookup | Result |
| --- | --- |
| Forward: registered name | Pass |
| Forward: unregistered name | Pass |
| Reverse: registered Primary Name | Pass |
| Reverse: no Primary Name | Pass |

The exact published [npm package](https://www.npmjs.com/package/helyx-names-snap/v/0.1.0) was subsequently installed and validated in MetaMask Flask.

Installation, identity, version, permissions and native positive and negative lookup cases passed.

The positive reverse lookup was exercised without relying on a previously saved contact.

## Scope and limitations

These demonstrations establish functional behavior in MetaMask Flask.

They do not establish standard MetaMask compatibility, mobile compatibility, allowlisting or official approval.

See the [architecture](ARCHITECTURE.md) and [release security review](RELEASE_SECURITY_REVIEW.md) for verification controls and remaining limitations.

## Evidence integrity

The original evidence archive contains sixteen screenshots, two original video recordings and two converted MP4 files.

All 20 files passed SHA-256 verification.

The presentation images are cropped copies of the original published-package screenshots. Browser controls and surrounding areas have been removed for clarity. The original evidence remains unchanged.

Checksums for the presentation images are recorded separately in [media/SHA256SUMS](media/SHA256SUMS).

<details>
<summary>Presentation image sources</summary>

| Presentation image | Original screenshot |
| --- | --- |
| installation.png | 11-npm-install-permissions.png |
| snap-management.png | 12-npm-snap-management.png |
| forward-resolution.png | 13-npm-forward-helyx.png |
| unresolved-name.png | 14-npm-forward-unresolved.png |
| reverse-resolution.png | 15-npm-reverse-helyx.png |
| no-primary-name.png | 16-npm-reverse-no-primary.png |
| readme-forward-resolution.png | 13-npm-forward-helyx.png |
| readme-reverse-resolution.png | 15-npm-reverse-helyx.png |

The README presentation images use tighter crops of the successful forward and reverse lookups.

</details>

<details>
<summary>Original evidence filenames and SHA-256 checksums</summary>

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
    689fd5328cf8e750685cacf9e69fa85073f85eef4196c392b00fea4418352ca1  screenshots/11-npm-install-permissions.png
    986883517bd597826cdf06ef60d8b6c99c91ec782fc75a2ca4b047215e552161  screenshots/12-npm-snap-management.png
    8c847661567dde5791bacb400a96ca275a3acb8b4821a351210e798cf41712e0  screenshots/13-npm-forward-helyx.png
    593fd30848b5064d323a211e0b9108a79b6fa14a22b4083edf564f59727031fd  screenshots/14-npm-forward-unresolved.png
    312d522781bb6cb6f407872bd407c6a953c866edcb4b4ef2ae1b2ab05d3ae6f4  screenshots/15-npm-reverse-helyx.png
    903849e63f20b55a25c3adac99a7241070732eca6cba7465214c3f083da5a4c6  screenshots/16-npm-reverse-no-primary.png

</details>

## Further reading

- [Flask validation history](FLASK_PROTOTYPE.md)
- [Release security review](RELEASE_SECURITY_REVIEW.md)
- [Test plan](TEST_PLAN.md)
- [Approval checklist](APPROVAL_CHECKLIST.md)
- [Original demonstration record](https://github.com/HelyxLab/helyx-names-snap/blob/898bae3/docs/DEMONSTRATION.md)
