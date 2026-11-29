# MetaMask approval checklist

**Status: Pending.** The target permissions, `endowment:name-lookup` and `endowment:network-access`, are protected under the current documented open-permissions list. Standard extension installation depends on allowlisting the published version. Recheck these requirements and the submission form before release. [Get allowlisted](https://docs.metamask.com/snaps/how-to/get-allowlisted/#open-permissions)

## Local release preparation evidence

- [x] Automated tests: 169 passed.
- [x] TypeScript type checking and explicit strict configuration.
- [x] Snap build and sandbox evaluation.
- [x] Standard and complementary Snapper scans, with coverage limitations recorded.
- [x] Review of remaining source findings and development dependencies.
- [x] Production dependency audit: zero reported vulnerabilities.
- [x] Local npm candidate contents and bundle integrity verified.
- [x] Consolidated security review prepared.
- [ ] Independent acceptance of proposed residual finding dispositions.
- [ ] Final publishable package verification.
- [ ] Current official requirements and submission form verification.

See the [release security review](RELEASE_SECURITY_REVIEW.md).
Local preparation evidence does not establish MetaMask approval.

## Documented prerequisites and submission

- [ ] Make the exact Snap source publicly readable and publish the package to the public npm registry. Verify alignment with MetaMask's documented compliance prerequisite. [Get allowlisted](https://docs.metamask.com/snaps/how-to/get-allowlisted/#prerequisites)
- [ ] Match `package.json` and manifest version and repository metadata. Match the manifest npm package name to `package.json`. Put a valid manifest, bundle and referenced icon in the npm package. Verify `source.shasum` against the exact packaged bundle using the official tooling. [Publish a Snap](https://docs.metamask.com/snaps/how-to/publish-a-snap/) · [Snaps files](https://docs.metamask.com/snaps/learn/about-snaps/files/)
- [ ] Use **Helyx Names** as the human-readable `proposedName` and in the submission. MetaMask excludes the words MetaMask, Snap, Meta and Mask from the submitted name. The technical project name is `helyx-names-snap`. [Submission requirements](https://docs.metamask.com/snaps/how-to/get-allowlisted/)
- [ ] Remove console logs, TODO comments, unused permissions and unused methods before submission. Run Snapper and resolve its reported security issues. [Get allowlisted](https://docs.metamask.com/snaps/how-to/get-allowlisted/#prerequisites)
- [ ] Check the final bundle against the documented approved-auditor trigger for `snap_getBip32Entropy`, `snap_getBip32PublicKey`, `snap_getBip44Entropy`, `snap_getEntropy` or `snap_manageAccounts`. The planned permission set and design exclude those methods. If a trigger applies, supply the approved third-party audit, the audited commit and the commit containing any fixes. Confirm applicability at submission. [Audit criteria](https://docs.metamask.com/snaps/how-to/get-allowlisted/#prerequisites)
- [ ] Submit the public source and npm URLs, exact version, builder name and URL, short and long descriptions, and a website URL when applicable. Provide a confidential escalation contact and at least one additional public customer support item. Prepare screenshots or promotional images and a demo video of both lookup flows for the form. [Submission requirements](https://docs.metamask.com/snaps/how-to/get-allowlisted/)
- [ ] Complete MetaMask's official review and obtain at least two approvals. If an audit applies, address all medium-or-higher findings for review. Confirm the version is listed and resubmit each future version through the documented update process. [Review and version updates](https://docs.metamask.com/snaps/how-to/get-allowlisted/)

## Official design guidance

- [ ] Confirm the final icon in the wallet installation and settings views, and provide meaningful alternative text where an integration renders it. The supplied square SVG is packaged unchanged and passed manifest validation and a 32 px circular-crop preview on light and dark backgrounds. Keep the display name within the recommended 21 characters. [Design guidelines](https://docs.metamask.com/snaps/learn/best-practices/design-guidelines/) · [Publish a Snap](https://docs.metamask.com/snaps/how-to/publish-a-snap/)

## Internal release criteria

- [ ] Verify that the released bundle requests only the two planned permissions. Check its RPC allowlist, fail-closed behavior, lookup privacy and lack of persistent recipient storage.
- [ ] Record dependency review, upstream attribution, reproducible build evidence, manifest and tarball checks, and passing [test plan](TEST_PLAN.md) results. Keep the registry runtime digest separate from the Snap bundle integrity value.
- [ ] Confirm package name availability, publisher access, applicable costs, a public support resource and the owner of the private escalation and security reporting channels.
- [ ] Test the exact allowlisted release in the standard desktop extension before public frontend integration. Use verified platforms in installation instructions. Mobile support, review outcome, timing and publication costs remain unverified.
