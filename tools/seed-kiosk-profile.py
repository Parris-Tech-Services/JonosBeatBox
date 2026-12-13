#!/usr/bin/env python3
"""Prepare the dedicated BeatBox Firefox profile; never grant mic or disable updates."""
import argparse
import os
import stat
import tempfile
from pathlib import Path

BEGIN = '// BEGIN BEATBOX KIOSK STARTUP'
END = '// END BEATBOX KIOSK STARTUP'
PREFS = '''user_pref("browser.startup.page", 0);
user_pref("browser.sessionstore.resume_from_crash", false);
user_pref("browser.aboutwelcome.enabled", false);
user_pref("browser.shell.checkDefaultBrowser", false);
user_pref("browser.newtabpage.enabled", false);
user_pref("media.navigator.permission.disabled", false);
user_pref("media.navigator.streams.fake", false);'''
BLOCK = BEGIN + '\n' + PREFS + '\n' + END + '\n'


def render(text):
    if text.count(BEGIN) != text.count(END) or text.count(BEGIN) > 1:
        raise ValueError('Incomplete or duplicate managed startup block')
    if BEGIN in text:
        a, b = text.index(BEGIN), text.index(END) + len(END)
        if b <= a:
            raise ValueError('Malformed managed startup block')
        if text[b:b+1] == '\n':
            b += 1
        text = text[:a] + text[b:]
    # Place managed preferences last, overriding older values only in this profile.
    return text.rstrip('\n') + ('\n' if text.rstrip('\n') else '') + BLOCK


def safe_file(path):
    if path.is_symlink():
        raise ValueError('Refusing symlink: ' + path.name)
    if path.exists():
        s = path.stat()
        if not stat.S_ISREG(s.st_mode) or s.st_nlink != 1 or s.st_uid != os.geteuid():
            raise ValueError('Unsafe profile file: ' + path.name)


def seed(profile, write=False):
    if profile.is_symlink() or not profile.is_dir() or profile.resolve() != profile.absolute():
        raise ValueError('Use an existing real dedicated profile directory')
    if profile.stat().st_uid != os.geteuid():
        raise ValueError('Profile must belong to current user')
    if any(os.path.lexists(profile / name) for name in ('parent.lock', '.parentlock', 'lock')):
        raise ValueError('Firefox profile locked; close it before retrying')
    target = profile / 'user.js'
    backup = profile / 'user.js.before-beatbox-startup'
    safe_file(target)
    safe_file(backup)
    old = target.read_text() if target.exists() else ''
    new = render(old)
    if old == new:
        return 'ALREADY_CONFIGURED'
    if not write:
        return 'CHANGE_REQUIRED'
    if target.exists() and not backup.exists():
        fd = os.open(backup, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        with os.fdopen(fd, 'w') as stream:
            stream.write(old)
    with tempfile.NamedTemporaryFile(mode='w', dir=profile, delete=False) as stream:
        temp = Path(stream.name)
        stream.write(new)
        stream.flush()
        os.fsync(stream.fileno())
    try:
        os.chmod(temp, 0o600)
        os.replace(temp, target)
    finally:
        temp.unlink(missing_ok=True)
    return 'CONFIGURED'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true', help='Explicitly seed the closed dedicated profile')
    args = parser.parse_args()
    if os.geteuid() == 0:
        parser.error('Run as the unprivileged BeatBox account, not root')
    profile = Path.home() / '.local/share/jonos-beatbox/firefox'
    print(seed(profile, args.write))
    print('Microphone: use Firefox site permission for http://127.0.0.1:8765 only. Updates remain enabled.')


if __name__ == '__main__':
    main()
