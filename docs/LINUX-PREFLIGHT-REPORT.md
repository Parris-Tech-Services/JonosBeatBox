# Installer preflight on real Linux — evidence report

**Task 19.** Runs the installer preflight and the full test suite on real Linux rather than
only syntax-checking on macOS. **Scope note:** this proves Linux behaviour, not Mint/Xfce
behaviour on the C260 — see "What this does not prove" at the end.

## Environment

| | |
| --- | --- |
| Host | macOS (this machine) |
| Runner | `colima` VM — **real Linux**, persistent disk |
| Distro / kernel | Ubuntu 24.04.4 LTS / 6.8.0-117-generic |
| Architecture | x86_64 |
| Root filesystem | **ext4** (not overlayfs, so the preflight's persistence check is meaningful) |
| bash / python3 | 5.2.21 / 3.12.3 |

Ubuntu 24.04 is the base distribution Linux Mint 22.3 is built on, which makes it the
closest faithful environment available without the C260 itself.

### Stubs used, and why (disclosed honestly)

| Stub | Reason |
| --- | --- |
| `xfconf-query` → exits 0 | Xfce isn't installed in the VM; the preflight only checks the command exists |
| `xfce4-session` → prints `4.18.3` | Same; the preflight parses a version string |
| `/etc/os-release` temporarily rewritten to `ID=linuxmint`, `VERSION_ID="22.3"` | The preflight refuses anything that isn't Mint; **restored on exit by a trap** |
| VM user added to the `sudo` group | Colima grants passwordless sudo via sudoers, not group membership, and the preflight requires the group |

No installer logic was altered for this test.

## Results

| Check | Result |
| --- | --- |
| Shell syntax, every script (`bash -n`) | **18/18 ok** |
| `verify-linux.sh` (embedded Python, SVG, localhost binding) as non-root | **5/5 PASS**, exit 0 |
| `tests/test-identify-disks.sh` | **16/16** |
| `tests/test-offline-bundle.sh` | **18/18** |
| `tests/test-update-offline.sh` | **18/18** |
| `tests/test-uninstall-coverage.sh` | **26/26** |
| `preflight-linux.sh` with a Mint 22.3 identity | **PASS** — "Mint 22.3, supported Xfce, x86_64, persistent root, separate administrator, available storage." |
| `setup-linux.sh --dry-run` | **exit 0**, printed the dry-run summary |

Side effects after the dry run — all absent, as required:

```
/opt/jonos-beatbox            absent
/home/jono                    absent
/var/lib/jonos-beatbox        absent
/usr/local/share/applications/jonos-beatbox.desktop   absent
```

## Fail-closed behaviour (also verified)

The preflight refuses, with a specific message, rather than proceeding:

| Situation | Message |
| --- | --- |
| Non-Mint distribution | `Linux Mint required.` |
| Container on overlayfs | `Boot installed Mint on a persistent filesystem, not live media.` |
| Missing tool (`sudo`, `xfconf-query`, `xfce4-session`) | `Required command missing: <tool>` |
| Run as root | `Run as the separate Mint administrator, without sudo.` |
| User not in `sudo` group | `Current user must belong to sudo group.` |

## Permissions

The installer sets `install -m 0644` for seven files and `install -m 0755` for two, and the
payload (`index.html`, `verify-linux.sh`) is world-readable (`-rw-r--r--`). Nothing is
installed world-writable, and nothing needs to be executable by a non-owner.

## What this does not prove

Deliberately not claimed:

- **Mint-specific behaviour** — real `xfce4-session`, `xfconf-query`, LightDM, the actual
  Xfce session.
- **A real install into `/opt`** — the dry run stops before any file is written, so the
  installed layout is not exercised here.
- **Autologin** (`--autologin`, LightDM fragment) — not exercised.
- **The C260 itself** — tasks 7, 8, 30 and 31 remain blocked on the hardware.

## Reproduce

```bash
colima start --cpu 2 --memory 4 --disk 20
colima ssh -- bash -lc 'cd <repo> && PATH=$HOME/stubs:$PATH bash preflight-linux.sh 0 .'
```
