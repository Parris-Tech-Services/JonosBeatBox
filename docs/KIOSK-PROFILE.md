# Firefox kiosk profile startup — task 150

13 December 2026. [seed-kiosk-profile.py](../tools/seed-kiosk-profile.py) prepares startup, new tab, first-run and crash-restore preferences for the existing dedicated Firefox profile. It does not modify any other browser profile, permission database, system policy, package source or update setting.

## Security decision

Do not globally grant microphone access. Do not enable test-only fake streams. A parent/admin should grant the microphone permission through Firefox's supported site permission UI for the actual local origin http://127.0.0.1:8765 in the dedicated profile only. Verify the actual origin matches the launcher, and run check-kiosk-readiness.py. No manual SQLite mutation. If Firefox requests permission after a profile reset, a parent must complete this step again.

Do not disable Firefox security updates just to suppress a kiosk prompt. Maintain Firefox through Mint's approved package update process in a maintenance window; test the installed Firefox build for update interruptions. The standalone startup seed is not a guarantee that Firefox will never display update UI.

## Maintenance, with Firefox fully closed

Run as the intended unprivileged desktop user from a reviewed checkout; never as root.

```sh
python3 tools/test-seed-kiosk-profile.py
python3 tools/seed-kiosk-profile.py
# Only after review, backup and confirmed maintenance window:
python3 tools/seed-kiosk-profile.py --write
python3 tools/check-kiosk-readiness.py
```

The default dry run writes nothing. The script requires an existing real dedicated directory, refuses lock files, symlinks/hardlinks and other-owner files, preserves pre-existing preferences, writes an atomic replacement with mode 0600 and retains the first original user.js as user.js.before-beatbox-startup. Do not delete locks to get past refusal. Review with the physical owner if a stale lock remains. Preserve the entire private profile separately before maintenance. Restore from the verified private backup if needed, with Firefox closed; resetting a user.js file alone does not necessarily reset preferences already applied to prefs.js.

## Evidence

Commits 60af11e and 6488437; 8/8 native Python unit tests passed on temporary directories, exact tested blobs 9c32fa39272e16aeac65d128852f4ffd22125d3f and 128d06dd3b32ef0b525ab7c56369de601927daf7 verified on main. Includes dry-run no writes, idempotence, original backup, malformed marker refusal, locked profile, symlink/hardlink refusal and unchanged permission database/no global bypass.

## Remaining acceptance

Task 150 remains partial. DeepSeek's installer and physical reservations are unchanged. Reconcile the seed into the actual installer/profile provisioning with the owner. Verify cold start, simulated abnormal exit with an isolated profile, actual permission persistence, first-run absence and update-prompt behavior on the installed Firefox version. No actual browser or physical profile changes by this batch.
