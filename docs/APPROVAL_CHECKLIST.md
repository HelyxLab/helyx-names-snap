# MetaMask approval checklist

Version `0.1.0` is published on npm and has been validated in MetaMask Flask. The published version was submitted for MetaMask allowlisting on November 29, 2026 (Brazil local date). Review and allowlisting are pending.

## Current status

- [x] Publish and validate version `0.1.0`.
- [x] Submit the published version for MetaMask allowlisting.
- [ ] Address reviewer requests, if any, and obtain required approvals.
- [ ] Confirm allowlisting of the reviewed version.
- [ ] Validate the allowlisted version in standard desktop MetaMask.
- [ ] Obtain authorization for public website integration.

Allowlisting does not imply endorsement or partnership with MetaMask or Consensys. See the [roadmap](../ROADMAP.md) for the planned integration.

## Release and submission preparation record

The sections below preserve the preparation checklist and the completion state recorded before submission. An unchecked historical item means its completion was not recorded in this checklist; it does not establish that the requirement was omitted from the submitted form. The submission itself is recorded above. Individual preparation items must not be treated as verified without supporting evidence.

The requested permissions, `endowment:name-lookup` and
`endowment:network-access`, are protected under the documented
open-permissions list reviewed on November 29, 2026.
Standard extension installation requires allowlisting.

[Get allowlisted](https://docs.metamask.com/snaps/how-to/get-allowlisted/)

## Local release preparation evidence

- [x] Automated tests: 169 passed.
- [x] TypeScript type checking and explicit strict configuration.
- [x] Snap build and sandbox evaluation.
- [x] Standard and complementary Snapper scans, with coverage limitations recorded.
- [x] Review of remaining source findings and development dependencies.
- [x] Production dependency audit: zero reported vulnerabilities.
- [x] Local npm candidate contents and bundle integrity verified.
- [x] Consolidated security review prepared.
- [x] Independent review of residual finding dispositions completed.
- [x] Official requirements and submission form reviewed on November 29, 2026.
- [x] Final publishable package verification.
- [ ] MetaMask reviewer acceptance of residual finding dispositions.

See the [release security review](RELEASE_SECURITY_REVIEW.md).
Local preparation evidence does not establish MetaMask approval.

## Functional validation

- [x] Local Snap installation in MetaMask Flask.
- [x] Snap identity, icon, version and permissions verified.
- [x] Native forward lookup of registered names.
- [x] Native forward lookup of an unregistered name.
- [x] Native reverse lookup of a registered Primary Name.
- [x] Native reverse lookup of an address without a Primary Name.
- [x] Reverse name suggestion attributed to Helyx Names.
- [x] Integration with native MetaMask contacts.
- [x] Live mainnet forward and reverse smoke tests: 4 passed.
- [x] Ten screenshots and two demonstration videos.
- [x] Original video recordings preserved.
- [x] SHA-256 verification of all 20 evidence files (14 local demonstration files and six published-package screenshots).
- [x] Demonstrations completed without transaction signing or submission.

See the [functional demonstration](DEMONSTRATION.md).

## Publication prerequisites

- [x] Confirm npm package name eligibility, publisher ownership and authentication requirements.
- [x] Confirm npm publication costs (no additional charge incurred).
- [ ] Reconfirm any applicable review costs before submission.
- [x] Obtain authorization to make the exact release source publicly readable.
- [ ] Confirm legal compliance with the documented submission prerequisites.
- [x] Prepare a separate publishable npm archive from the reviewed candidate.
- [x] Verify package name, version, repository metadata, manifest, bundle and referenced icon.
- [x] Verify `source.shasum` using the official Snap tooling.
- [x] Verify the released bundle requests only the two intended permissions.
- [x] Preserve the reviewed RPC restrictions, fail-closed behavior, lookup privacy and absence of persistent recipient storage.
- [x] Record source revision, build evidence, dependency review, upstream attribution and final archive integrity.
- [x] Keep the registry runtime digest separate from the Snap bundle integrity value.
- [x] Obtain explicit authorization for npm publication.
- [x] Publish the verified archive to the public npm registry.
- [x] Verify the published package contents and integrity.

References:

- [Allowlisting prerequisites](https://docs.metamask.com/snaps/how-to/get-allowlisted/#prerequisites)
- [Publish a Snap](https://docs.metamask.com/snaps/how-to/publish-a-snap/)
- [Snaps files](https://docs.metamask.com/snaps/learn/about-snaps/files/)

## Published package validation

- [x] Install the exact published package version using Snap Install Tester in MetaMask Flask.
- [x] Verify installation, display name, icon, version, settings description and permissions.
- [x] Verify native forward and reverse lookup behavior, including positive and negative cases.
- [x] Archive six published-package screenshots and verify SHA-256 integrity.
- [ ] Confirm public privacy, security and support documentation links resolve.

## Support and security reporting

- [x] Support FAQ prepared.
- [x] Privacy and security documentation prepared.
- [ ] Verify public GitHub Issues and FAQ availability.
- [x] Activate and verify private vulnerability reporting.
- [ ] Provide a confidential escalation email directly to MetaMask.

See [support](SUPPORT.md) and the [security policy](../SECURITY.md).

## Official submission requirements

- [x] Human-readable name: Helyx Names.
- [x] Technical package name: helyx-names-snap.
- [x] Local SVG icon and wallet presentation verified.
- [x] Approved third-party audit trigger reviewed.

The reviewed candidate does not request `snap_getBip32Entropy`,
`snap_getBip32PublicKey`, `snap_getBip44Entropy`,
`snap_getEntropy` or `snap_manageAccounts`.

The documented approved-auditor requirement is therefore not
triggered by the reviewed permission set. Reconfirm applicability
before submission.

- [ ] Recheck the current official requirements and submission form.
- [ ] Provide the public source URL and npm package URL.
- [ ] Provide the exact published version.
- [ ] Finalize the short and long descriptions.
- [ ] Confirm builder identity, website and project country.
- [ ] Confirm public support and confidential escalation contact.
- [ ] Provide the required CLI and published-package validation answers.
- [ ] Provide residual Snapper dispositions and coverage limitations for review.
- [ ] Confirm required compliance statements.
- [ ] Obtain explicit authorization before submitting the form.

References:

- [Official submission form](https://consensys-software.typeform.com/snaps-request)
- [Submission requirements](https://docs.metamask.com/snaps/how-to/get-allowlisted/#submit-your-snap)
- [Audit criteria](https://docs.metamask.com/snaps/how-to/get-allowlisted/#prerequisites)

## Optional submission materials

- [x] Forward resolution demonstration video prepared.
- [x] Reverse resolution demonstration video prepared.
- [x] Supporting screenshots prepared.
- [ ] Decide whether to provide a separate Snap website URL.
- [x] Include promotional images in the planned submission.
- [ ] Prepare and validate the three promotional images.
- [x] Include both demonstration videos in the planned submission.
- [ ] Prepare and verify reviewer-accessible video URLs.

The reviewed submission form treats promotional images and
demonstration videos as optional.

If promotional images are supplied, prepare exactly three
960 x 540 JPG or PNG images, subject to the current form requirements.

Existing screenshots are functional review evidence and are not
represented as formatted promotional assets.

## Official design guidance

- [x] Square SVG icon validated locally.
- [x] Circular-crop preview on light and dark backgrounds.
- [x] Icon verified in Flask installation and settings views.
- [x] Display name within the recommended 21 characters.
- [x] Confirm the published Snap presentation in MetaMask Flask.
- [ ] Confirm npm README rendering and documentation links.
- [ ] Preserve meaningful alternative text where the integration renders the icon.

[Design guidelines](https://docs.metamask.com/snaps/learn/best-practices/design-guidelines/)

## Allowlisting and public integration

- [ ] Complete the official MetaMask review.
- [ ] Address reviewer requests and applicable audit findings.
- [ ] Obtain the required review approvals.
- [ ] Confirm allowlisting of the exact published version.
- [ ] Validate installation in standard desktop MetaMask.
- [ ] Validate native forward and reverse lookup in standard desktop MetaMask.
- [ ] Obtain authorization for public frontend integration.

Use only verified platforms in installation instructions.
Mobile compatibility, review outcome and review timing remain
unverified.

Each future version must follow the documented update process.

[Review and version updates](https://docs.metamask.com/snaps/how-to/get-allowlisted/#allowlist-review)
