# Administrator access and break-glass recovery

No password or private key is stored in this repository.

## Independent paths

1. **Owner admin — `beatboxadmin`**
   - SSH key login from the owner's Mac.
   - Strong random password stored in the macOS Keychain as `jonos-beatbox-admin` and in `~/.jonos-beatbox-admin` (mode 0600).
   - Member of `sudo` and `adm`.
2. **Break-glass admin — `beatboxrecovery`**
   - Separate account with independent `sudo` rights.
   - SSH key login plus a separate random password stored in the Keychain as `jonos-beatbox-recovery` and `~/.jonos-beatbox-recovery` (0600).
   - Used only if the owner admin is unavailable; not used for routine work.
3. **Automation — `beatboxops`**
   - SSH key only (`~/.ssh/beatboxops_ed25519` on the Mac), password login locked.
   - `NOPASSWD: ALL` through `/etc/sudoers.d/90-beatboxops`, intended for local-network agent work.
   - Independent of every password, so a bad password rotation cannot remove root access.
   - **Disable or remove before gifting** if unattended agent access is no longer wanted.
4. **Physical break-glass**
   - GRUB `init=/bin/bash` / Mint recovery USB; procedure is in `RECOVERY.md`.

## Rotation protocol

Use `tools/rotate-admin-password.sh USER` as root. It:

1. Backs up the old shadow entry root-only.
2. Generates and sets a new random password.
3. Recomputes the SHA-512 hash and verifies it matches.
4. Restores the old hash automatically if verification fails.
5. Leaves the verified new secret in `/root/.rotation-USER` for the caller to store.

After running it: retrieve the secret over an authenticated session, store it in the Keychain and offline copy, verify `sudo` in a **new** session, then delete `/root/.rotation-USER`.

Never close the last root/ops session until the new credential has been verified from a separate session.

## Handover

Before gifting, disable SSH and the automation/recovery accounts unless the owner explicitly wants remote maintenance. Retain the owner admin password offline and the physical recovery procedure.
