# Optional music apps — catalogue and session controller

Tasks 259, 261, 262 (partial software slice). Commit 14085c0, module blob 459ba39f14dfdf5df0b324c21edd578de1bf607e. The candidate is not linked into shipped pages and has no real launch broker or installed third-party apps. Stable and machine configuration unchanged.

## Implemented

- Eleven fixed catalogue entries from tasks 247–257; five ordinary options and six advanced/experimental options hidden by default. No remote URLs, commands or paths in the launch UI. Inventory defaults to unavailable, accepts only known IDs, rejects duplicates and treats explicit ready as distinct from installed. Version is bounded and rendered as text.
- Accessible semantic headings/list/status, labelled Open/Return buttons, decorative icons and disabled unavailable items. Native layout/theme styling and parent authentication remain to integrate.
- Serialized state transitions: unavailable, idle, checking, pausing, opening, running, closing, uncertain and restore-failed. Pause precedes launch; a confirmed idle reply precedes restoring BeatBox. Uncertain operation or mismatched acknowledgement never resumes capture. Duplicate requests while busy are ignored. Explicit session check reconciles an external exit; restore failure offers retry.
- No network request, process execution, browser navigation, persistent settings, audio capture or arbitrary URL handling in this standalone module. Host and transport are injected, not implemented here.

## Reproduce

Run `node modules/external-apps.js --self-test` in a checkout. The exact committed factory and self-test were evaluated in the connector JavaScript runtime: 47 assertions passed, including mocked DOM mounting, known/unknown IDs, disabled/advanced apps, duplicate inventory, audio snapshot, pause failure, launch rejection, transport ambiguity, mismatched acknowledgement, close/restore, concurrency and external exit. Native Node and real browser/device runs remain to be done; these are deterministic checks, not hardware acceptance.

## Required integration contract (260–264)

Keep actual launcher implementation separate from the three-file unattended updater. Before mounting, acquire the existing app:index and appropriate launcher/test resources under AGENTS.md. Embed the reviewed module into the relevant Settings page; provide a consistent local CSS layout and browser/keyboard/zoom verification. Do not add arbitrary script paths or change the application origin. The ordinary user view must not expose unreviewed applications; the advanced flag must come from a real parent authorization context, not a user-controlled query parameter. The backend must enforce its own allowlist and authorization regardless of frontend controls.

### Transport

The injected adapter exposes async status(operationOrNull), open(id, operation), close(id, operation). Requests carry only fixed catalogue IDs and opaque operation identifiers, never a command/path/URL. Use authenticated/validated loopback-only routes with exact origin/host checks, no cross-origin permissions, bounded bodies and per-session CSRF defense. Root-owned reviewed inventory and allowlist, unprivileged launches, isolated profiles, no broad process killing. Verify readiness on device; installed is not sufficient. No direct remote browsing or package installation from the UI.

Status with no operation returns idle only when the broker can authoritatively confirm no external session, plus apps entries with id/state/version. With an operation, it must echo exactly that operation only after its disposition is known, reporting current running/idle state and matching app when running. Unknown, stale or still-in-flight operations must never be reported as settled idle. An idempotent operation journal must prevent duplicate or reordered launch/close operations, bind operations to the authorized session, and retain enough state to reconcile an ambiguous timeout. Do not use a historical cached running receipt as proof a process is still alive. Client adapter must bound request duration and not turn timeout into success. Recover broker state after restart before permitting audio resume. UI status refresh is manual in this candidate; add bounded process-exit observation/polling, timeout and disposal in real integration.

### Host

host.pause() must preserve the current view, focus, XP and saves; stop active practice and playback, release microphone tracks, timers/analysis and any other audio ownership before resolving a snapshot. If it rejects, it must leave the original session usable (atomic failure). host.restore(snapshot) must be idempotent and restore only prior microphone intent, not override an explicitly off microphone or award XP. Restore view/focus and show clear permission/reconnect status. A successful return is not guaranteed by closing a browser window; require broker-confirmed process/audio release. Add reliable recovery on reload or pagehide, no second competing kiosk, and do not resume capture while an external session is uncertain.

### Device tests

1. Start from verified current stable, preserve data and rollback, and install a reviewed local app separately.
2. Test unavailable and installed-but-unverified inventory, ordinary vs parent-only options, no remote requests, denied permission and forged/unknown requests.
3. Compare actual mic tracks and process ownership before launch, during use and after close/crash; verify single-app policy and proper kiosk return.
4. Repeat from mic-off and mic-on, with active practice and unsaved beat, permission denial and device removal/reconnect. Preserve XP and other saves; confirm original settings.
5. Verify actual C260 performance and offline use, full native browser regressions and physical acceptance before enabling or publishing. Record version and hashes.

No claim of working app launches or physical audio handover until broker, host, installation and native acceptance are complete.
