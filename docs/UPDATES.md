# Automatic application updates (owner directive, 12 December 2026)

See [stable update channel](../updates/README.md) and [mandatory agent policy](../AGENTS.md). The new automatic app-only update path is being integrated separately; the manual offline bundle and OS-maintenance instructions below remain valid. Do not use the legacy unattended `--yes` bundle installer to execute newly downloaded privileged scripts. First stable release and physical deployment require verification.

# Updating Jono's BeatBox offline — and rolling back

**Task 34.** The C260 has no reliable internet path, so updates are shipped as a **bundle**
and applied locally. Every update is reversible.

## How an update works

| Step | What happens |
| --- | --- |
| 1 | The current `/opt/jonos-beatbox` is copied to `/var/lib/jonos-beatbox/backups/<UTC timestamp>` |
| 2 | The new bundle is verified against its `SHA256SUMS` — **any mismatch aborts before anything changes** |
| 3 | `setup-linux.sh` from the bundle installs the new version |
| 4 | The version is recorded in `/var/lib/jonos-beatbox/version` |

## Update

```bash
# 1. Build the bundle on the machine that has the repository
bash tools/make-offline-bundle.sh          # -> dist/jonos-beatbox-offline-<sha>.tar.gz

# 2. On the C260, preview and then apply
bash update-offline.sh --bundle jonos-beatbox-offline-<sha>.tar.gz --dry-run
bash update-offline.sh --bundle jonos-beatbox-offline-<sha>.tar.gz
```

The bundle can also be fetched over the LAN: `--bundle http://<host>:8000/b.tgz`.

`--dry-run` prints the plan — including exactly which files would be removed or replaced —
and changes nothing. Without `--yes`, the update asks for confirmation at the terminal, so
an update can never be started by an unattended script.

## Roll back

```bash
bash update-offline.sh --list              # show available backups
bash update-offline.sh --rollback          # restore the most recent one
bash update-offline.sh --rollback --to 20261207T225500Z
```

Rolling back first preserves the *current* application as a `-pre-rollback` backup, so a
rollback is itself reversible.

## Release notes template

Keep them short, factual and dated. Put the file next to the bundle it describes.

```markdown
## <version / git sha> — <date>

Built from commit: <sha>
Bundle: jonos-beatbox-offline-<sha>.tar.gz
Bundle SHA-256: <hash printed by make-offline-bundle.sh>

### Fixed
- ...

### Changed
- ...

### Verified
- tools/test suite: X/Y pass
- On the C260: <what was actually tested, or "not yet tested on hardware">

### Rollback
    bash update-offline.sh --rollback
```

**Rule:** never claim hardware verification that did not happen. Write "not yet tested on
hardware" instead.

## Safety properties, and how they are enforced

| Property | Enforced by | Proof |
| --- | --- | --- |
| A damaged bundle can never be installed | `SHA256SUMS` verification before any change | `tests/test-update-offline.sh` tampers a file and asserts refusal |
| An update always leaves a way back | timestamped copy before installing | the same test asserts the previous version is in the backup and is restored by `--rollback` |
| A dry run changes nothing | `run()` prints instead of executing; installer step skipped | asserted against a live marker file |
| Nothing writes a disk | no partitioning/formatting tool is referenced | static check for `dd`/`mkfs`/`parted`/`sgdisk`/`wipefs`/`fdisk` |
| Approval is explicit | terminal confirmation unless `--yes` | code path is guarded; `--yes` is required for unattended use |

## Current state

- `update-offline.sh`, `tools/make-offline-bundle.sh` and `install-offline.sh` are
  committed and covered by tests (18/18 and 18/18).
- **Not yet run on the C260.** Update, rollback and dry-run have been exercised against
  temporary directories with a stub installer, not against a real Mint install.
