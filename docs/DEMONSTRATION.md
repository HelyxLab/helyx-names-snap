# Functional Demonstration

Version: 0.1.0.

## Environment

- Genesis L1 mainnet (eip155:29).
- Brave with MetaMask Flask.
- Isolated development profile and unfunded test account.
- Private Helyx Names frontend integration.
- Local Snap installation.
- No transaction signing or submission.

## Evidence

The November 27, 2026 demonstration produced five screenshots
covering Snap management, three successful forward lookups
and one unresolved name.

The November 29, 2026 video demonstrates:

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

## Video properties

- Duration: approximately 104 seconds.
- Resolution: 1850 x 1046.
- Original recording: WebM.
- Submission copy: MP4 (H.264).
- No audio.
- Original recording preserved without modification.
- Converted video passed complete decoding validation.
- Visual review performed on sampled frames.

## Scope and limitations

The demonstration confirms native forward lookup in MetaMask
Flask and the private frontend installation flow.

Native reverse lookup dispatch remains unverified.
The reverse resolver and handler are implemented and covered
by automated tests.

The demonstration does not establish standard MetaMask
compatibility, allowlisting or official approval.

Media files are retained separately from the source repository
and excluded from the npm package.

## Evidence integrity

SHA-256 checksums:

    b641fe0b70a572fcc5d7c4cab626d420978dadc4ceda5466b0187c2635734ed8  helyx-names-snap-demo-original.webm
    a94867b585e5be4c1c21e01a293852b9b78983a8f88d46eaaf75157913ca74e8  helyx-names-snap-demo-0.1.0.mp4
    d1a6a05d3082e97f46b6e79860d8f712b2fac79c0d51921d04b639334f4a2014  screenshots/01-snap-management.png
    ec096a8fd5e2d896c91d9c2b647255016dc894c5aeeb3ffa4f96961a41a1636c  screenshots/02-forward-helyx.png
    c21d975a7cca77da62e7c58a13fb22dbf54e8f7f78e4b3392ea45e6b1c4218b4  screenshots/03-forward-lucas.png
    618fe99d6b72aee1d22b587801971f9ce392a5c4f7b9283d98c30637d6cdb2bb  screenshots/04-forward-helyxlab.png
    677a636992bd7fbb0d1105e056c582cb413430f3adfcdf78e488aa8bb45d16f7  screenshots/05-unresolved-name.png

See also:

- [Flask validation](FLASK_PROTOTYPE.md)
- [Release security review](RELEASE_SECURITY_REVIEW.md)
- [Approval checklist](APPROVAL_CHECKLIST.md)
