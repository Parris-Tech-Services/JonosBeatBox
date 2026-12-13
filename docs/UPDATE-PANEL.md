# Settings → Software updates — task 172

Owner requests a Google Play-style manual update check with truthful status. The existing automatic five-minute updater remains enabled. Do not introduce a second updater or expose a shell/administrator action to the browser.

## Implemented candidate (main)
- modules/update-panel.js (a57a5f0, 6cdc6bb): checking, available/download verification, latest already installed, installed/reload, offline/error, rollback, unknown and last-check states. Uses only two same-origin endpoints; does not automatically restart a practice session. The currently running page's version badge and installed release sequence are separate values.
- tools/integrate-update-panel.cjs (1a66491): inserts the panel inside Sound & visual settings; preserves both original app scripts, existing IDs and all visual modes. Generates a separate output and refuses overwrite/reapplication.
- tools/test-update-panel.cjs (99b8b49): 17 model/structural checks passed against index blob 3e7299c888e7bdb70cde5faf635c2c661cbedc43 using the same test body in the JS tool runtime. Exact source readback verified. Run native Node checks and a browser integration test on the current build.
- tools/update-status.py (db3f60f, aed291f): wraps the existing auto-update.py under the same file lock, captures only safe sequence/state/timestamp metadata, provides fixed localhost routes, rate-limits manual checks and rejects cross-origin POST, untrusted Host, unexpected body and symlink marker. The browser never contacts GitHub. tools/test-update-status.py (3204462) provides nine Python fixtures; actual Python execution and installed service integration not yet verified here (direct raw GitHub DNS unavailable in the test container).

## One-time integration — DeepSeek / app claim owner

Do not publish an app page requiring the new routes before the existing launcher and service have been safely upgraded and tested. Coordinate with the current app:index, installer:setup and stable-channel claim owners. Do not overwrite Codex's unfinished work. The following is an implementation contract, not a claim of deployed configuration.

1. Generate a candidate with `node tools/integrate-update-panel.cjs index.html /tmp/beatbox-update-preview.html`. Review, integrate under the app:index lease, and bump the semantic version for the release. Preserve existing practice and microphone code.
2. Install the reviewed update-status.py beside auto-update.py in the existing root-owned /usr/local/libexec/jonos-beatbox directory. In the embedded/installed launcher import UpdateRoutes from that fixed root-owned file (e.g. importlib.util.spec_from_file_location); rename existing Handler to BaseHandler and define Handler(UpdateRoutes, BaseHandler). Keep existing path allowlist and loopback bind. Change CSP connect-src 'none' to connect-src 'self' ONLY; retain all other directives, no CORS headers and no external browser requests. The local routes are GET /update-status.json, POST /update-check (empty body and exact custom header + origin). Do not accept arbitrary URLs, arguments, paths or command names from requests.
3. Provision /var/lib/jonos-beatbox-update as root-owned mode 0755 and one regular file request as root-owned, with the primary group of the actual kiosk account, mode 0664. Do not make the directory writable by the kiosk or updater. Initialise the marker's mtime to epoch once; never replace a suspicious existing path, symlink or hard link. The launcher may write only this marker; the updater status file is written by beatbox-update in the existing managed root.
4. Add a systemd path unit named jonos-beatbox-update-request.path:
   ```ini
   [Unit]
   Description=Manual BeatBox application update request
   [Path]
   PathChanged=/var/lib/jonos-beatbox-update/request
   Unit=jonos-beatbox-update.service
   TriggerLimitIntervalSec=60s
   TriggerLimitBurst=5
   [Install]
   WantedBy=multi-user.target
   ```
   Verify directive support on installed Mint systemd. This unit triggers the EXISTING non-root sandboxed service; no new sudo or polkit grants. Change its ExecStart (via reviewed unit/drop-in) to /usr/bin/python3 /usr/local/libexec/jonos-beatbox/update-status.py, preserving User=beatbox-update, Group=beatbox-update, hardening, timeout, and existing timer. No downloaded Python or shell code runs as root. Enable path unit after test; ensure timer continues. Do not let the launcher call systemctl/sudo. Test read-only status and marker permissions before enabling. Integrate into future setup/install path without replacing managed symlinks.
5. Existing static runtime audit currently flags all fetch calls; refine it narrowly for the two reviewed localhost update routes ONLY and retain external-network protections. Use actual browser network assertions to reject every non-loopback request; never add arbitrary allowlist entries or weaken CSP further. Run test-update-panel.cjs, test-update-status.py, the current updater suite, local server tests (extend for routes, Host/origin/method rejection, marker cooldown, existing pages), and app behaviour tests. Verify wrapper with real updater temporary fixtures: successful/no-change, available, failed download, corrupt hash, rollback, stale check, marker event.
6. On Lenovo: verify Settings panel state before, during and after manual check; a published new sequence is downloaded by existing service, hashes match and reload is user-confirmed. Verify repeated checks show latest installed only with successful matching manifest. Disconnect internet; confirm safe offline error and uninterrupted Free Play. Restore connectivity, test automatic timer, path trigger, rollback, and safe reload. Record actual served version/hash/status in issue #5 and backlog task 172. If the launcher/service is unavailable, the panel must say so, not claim latest installed.

## Release decision
This is a committed implementation candidate, not yet in the installed index.html. Keep the previous stable channel working. DeepSeek owns physical and stable release; app:index and installer:setup remain separately claimed. No changes were made to the physical device or existing service by this task. Publish only after integration and actual test evidence.

## Physical integration — 13 December 2026

Installed the reviewed launcher candidate and helpers on the C260. The launcher now serves `/update-status.json`, `/update-check`, `/update-versions.json` and `/update-version` from the fixed root-owned scripts; CSP `connect-src` is `self`; both request markers are pre-provisioned root-directory files writeable by the kiosk owner and the restricted updater group. The existing update service ExecStart now runs `update-status.py` as `beatbox-update`, and `jonos-beatbox-update-request.path` triggers it.

Live evidence: Settings showed **“Latest update is already installed”**, **Installed release 18**, and last check at 2:27 pm. The manual button triggered the existing service (`No new stable release`) and the version selector listed **v1.0.17 · Release 18 (installed)**. Physical switch-to-older-release acceptance remains open because only release 18 is retained.
