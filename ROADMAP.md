# Roadmap

## Completed milestones

1. **Complete.** Initial documentation and TypeScript project setup.

2. **M8.3 complete.** The local TypeScript compatibility prototype
   was validated in Brave and MetaMask Flask on November 27, 2026.
   Forward dispatch and negative chain and TLD filtering passed.
   Both RPCs passed historical EIP-1898 and runtime digest checks.
   Sandbox encoding, SHA-256, abort reason propagation and synthetic
   late-result suppression passed.

   [Validation record](docs/FLASK_PROTOTYPE.md#m83-completion-evidence)

3. **M8.4 complete.** Verified registry resolution implemented.

   - M8.4.1 and M8.4.2: Flask retests passed.
   - M8.4.3: Network-independent ABI codec implemented.
   - M8.4.4: Verified forward resolution implemented.
   - M8.4.5: Verified reverse resolution implemented.
   - M8.4.6: Native `onNameLookup` handler implemented.
   - M8.4.7: Implementation review, icon integration and manual validation completed.
   - M8.4.8: Initial functional demonstration completed.

   Both lookup directions use pinned registry runtime checks,
   two-provider agreement and final canonical rechecks.
   Reverse results require same-invocation and same-block
   forward verification.

   [Architecture](docs/ARCHITECTURE.md#verified-registry-resolution)
   · [Test plan](docs/TEST_PLAN.md)

4. **M8.5 implemented and partially validated.** Private frontend
   installation, connection status, recovery, same-origin request
   coordination and native forward lookup passed manual Flask
   validation.

   The recorded integration checkpoint passed 460 frontend tests.
   Full screen-reader testing and revocation during pending
   confirmation remain open.

   Public frontend integration remains deferred until allowlisting
   and standard extension validation.

   [Integration evidence](https://github.com/HelyxLab/helyx-names/blob/9b9b66f6ac93ecdb17e1c1c3478ee6681895c7b4/SNAP_INTEGRATION.md)

## M8.6 - Release preparation

Status: Complete as of November 29, 2026.

- [x] M8.6.1: Initial independent code and security review.
- [x] M8.6.2: Snapper review and TypeScript refinements.
- [x] M8.6.3: Dependency review and residual finding dispositions.
- [x] M8.6.4: Private npm candidate and package integrity verification.
- [x] M8.6.5: Submission documentation and operational preparation.
- [x] M8.6.6: Final independent security and compliance review.
- [x] M8.6.7: Native reverse lookup and additional mainnet validation.
- [x] M8.6.8: Final documentation review and local checkpoint.

### Release preparation results

- 169 automated tests passed.
- Four live mainnet smoke tests passed.
- Native forward and reverse lookup demonstrated in MetaMask Flask.
- Positive and negative lookup behavior demonstrated.
- Native name suggestions attributed to Helyx Names.
- Native contact integration demonstrated.
- Ten screenshots and two demonstration videos retained.
- All fourteen evidence files passed SHA-256 verification.
- No production dependency vulnerabilities reported.
- Audited production bundle preserved.
- Independent code and security readiness review passed.

At this checkpoint, publication remained disabled pending
explicit authorization and completion of the publication prerequisites.

[Release security review](docs/RELEASE_SECURITY_REVIEW.md)
· [Functional demonstration](docs/DEMONSTRATION.md)
· [Approval checklist](docs/APPROVAL_CHECKLIST.md)

## M8.7 - Publication and allowlisting

Status: npm publication and published-package functional validation complete
as of November 29, 2026 (Brazil local date). Submission preparation remains in progress.

### M8.7.1 - Publisher preparation

- [x] Confirm npm package name eligibility.
- [x] Establish and secure publisher access.
- [x] Confirm authentication and publication requirements.
- [x] Confirm npm publication costs (no additional charge incurred).

### M8.7.2 - Public source preparation

- [x] Obtain explicit authorization for public source release.
- [x] Verify the exact source revision and repository contents.
- [x] Make the reviewed source publicly readable.
- [x] Prepare public support, privacy and security documentation.
- [x] Activate and verify private vulnerability reporting.

### M8.7.3 - npm publication

- [x] Prepare the final publishable package.
- [x] Verify package contents, manifest and bundle integrity.
- [x] Obtain explicit publication authorization.
- [x] Publish version 0.1.0 to the public npm registry.
- [x] Verify the published archive and its integrity.

### M8.7.4 - Published package validation

- [x] Install the exact published version in MetaMask Flask
  using Snap Install Tester.
- [x] Verify identity, icon, version and permissions.
- [x] Verify native forward and reverse lookup.

The six published-package screenshots were retained with the earlier
evidence. All 20 files passed SHA-256 verification.

[Published package](https://www.npmjs.com/package/helyx-names-snap/v/0.1.0) · [Validation evidence](docs/DEMONSTRATION.md)

### M8.7.5 - Submission preparation and review

- [ ] Reconfirm the official submission requirements and any applicable review costs.
- [ ] Verify public documentation links and support resources, including npm presentation.
- [ ] Finalize builder information and Snap descriptions.
- [ ] Prepare three promotional images at 960 x 540 pixels,
  subject to the current submission form requirements.
- [ ] Prepare reviewer-accessible demonstration videos.
- [ ] Prepare supporting functional screenshots.
- [ ] Confirm public support and confidential escalation contacts.
- [ ] Provide applicable security review evidence.
- [ ] Obtain explicit submission authorization.
- [ ] Submit the exact published npm version for allowlisting.
- [ ] Address reviewer requests and obtain required approvals.
- [ ] Confirm allowlisting of the published version.

Promotional images and demonstration videos are optional under
the reviewed submission form. They are included in the planned
submission materials to support a comprehensive review.

## M8.8 - Standard extension validation and public integration

Status: Pending allowlisting.

- [ ] Install the approved version in standard desktop MetaMask.
- [ ] Verify native forward and reverse lookup.
- [ ] Verify installation, permissions and supported platforms.
- [ ] Complete outstanding private integration checks.
- [ ] Obtain explicit authorization for public frontend integration.
- [ ] Integrate the approved version with Helyx Names.
- [ ] Verify the public integration without changing registry contracts.
- [ ] Prepare official release documentation and backups.
- [ ] Publish the authorized release and announcement.

## Residual validation scope

The following remain outside the completed validation scope:

- Underlying transport cancellation during a real RPC stall.
- Canonicality enforcement against a known orphan block.
- Independent confirmation of RPC infrastructure independence.
- RPC data retention and sharing practices.
- Standard MetaMask compatibility before allowlisting.
- Mobile compatibility.
- External acceptance of residual scanner findings.

The verified resolver security requirements remain mandatory.
No security checks should be weakened to obtain compatibility
or publication approval.

Use the [test plan](docs/TEST_PLAN.md),
[release security review](docs/RELEASE_SECURITY_REVIEW.md)
and [approval checklist](docs/APPROVAL_CHECKLIST.md)
for detailed validation and release requirements.
