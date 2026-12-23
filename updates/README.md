# Stable update channel — Jono's BeatBox

This is the owner-authorised publication point for tested application releases. Development pushes do **not** deploy automatically. A push of an approved stable manifest to main is the deployment trigger once the Lenovo updater is installed and verified.

## Release process (mandatory for all agents)

1. Read AGENTS.md and live claims. Push improvements and test evidence to the canonical repo. The integration owner merges tested changes into main; keep all existing modes available.
2. Verify the intended immutable main commit, including application launch, all modes, offline navigation, audio checks, and update/rollback tests. Record hardware limitations accurately.
3. Coordinate the stable-channel claim with the integration owner. The publisher and updater implement schema 1: sequence (increasing integer), commit (full SHA), files (allowlisted filename → sha256 and byte size), evidence (public-safe test report). Current allowlist: index.html, drum-tutor.html and beat-lab.html. Add other assets only after updater/launcher allowlists and tests are updated. No executable OS scripts.
4. From a clean checkout, preview with `python3 tools/publish-update.py --commit FULL_SHA --sequence N --evidence docs/RELEASE-REPORT.md`. Re-run with --write to create updates/stable.json. Review the result, commit and push normally (never force). Coordinate with the updater owner before first publication. Check the remote manifest after push.
5. The Lenovo should poll this channel at a modest interval, fetch assets by immutable SHA over HTTPS, verify size and hashes before activation, preserve last known good version, and report local version. Only application data is auto-updatable. Do not execute downloaded code as root or change OS settings. A rollback must not be immediately overwritten by the same failed release. A new version should take effect when the app is safely reopened; avoid interrupting an active practice session.
6. Confirm deployed bytes/version on the actual device and record evidence. If offline, retain last known good and retry later. No private network addresses, credentials, device logs or personal data in this public repository.

## Current channel

Stable sequence 37 is published. See [release 37 and portable update repair](../docs/UPDATE-37-HANDOFF.md) for immutable source, software tests and physical adoption limitations. Historical releases remain immutable. Follow [automatic update installation and acceptance](../docs/AUTO-UPDATE.md) for appliances; separate launcher maintenance is required where the local server lacks update routes. Offline maintenance/rollback remains available.

Publisher core validation: 9/9 local checks passed against exact Git blob ea8a199af7b7443eaf5854890a7e588607fcf634. Remote Git fetch/push and actual updater/device interoperability not yet verified. SHA256 checks protect integrity; they are not independent signatures against compromise of a trusted repository publisher. Protect release permissions and do not use a public write credential on the Lenovo.
