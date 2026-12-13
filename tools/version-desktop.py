#!/usr/bin/env python3
"""Persistent unprivileged version chooser, also available with old app releases."""
import argparse
import importlib.util
import secrets
import shutil
import subprocess
import time
from pathlib import Path

def load(name):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(name + ".py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--list", action="store_true")
    args = parser.parse_args()
    u, v = load("auto-update"), load("version-switch")
    root = Path("/opt/jonos-beatbox/managed")
    c = v.catalog(u, root)
    if args.list:
        print("Installed release", c["installed"], "Pinned:", c["pinned"])
        for r in c["releases"]:
            print(r["sequence"], r["version"] or "(version not labelled)")
        return 0
    if not shutil.which("zenity"):
        raise SystemExit("Version chooser needs Zenity; use --list for status and ask an administrator to restore the chooser.")
    rows = ["resume", "Follow latest verified release"]
    for r in c["releases"]:
        n = r["sequence"]
        label = ("v" + r["version"] + " · " if r["version"] else "") + "Release " + str(n)
        if n == c["installed"]:
            label += " (installed)"
        rows += ["select:" + str(n), label]
    cmd = ["zenity", "--list", "--title=BeatBox versions", "--text=Choose a retained release or follow latest. Settings are kept on this computer.",
           "--column=Action", "--column=Version", "--hide-column=1", "--print-column=1", "--width=560", "--height=360", *rows]
    r = subprocess.run(cmd, capture_output=True, text=True, check=False)
    if r.returncode:
        return 0
    action = r.stdout.strip()
    if action not in rows[::2]:
        raise SystemExit("Invalid selection")
    message = ("Follow the newest retained verified release and resume updates?" if action == "resume" else
               "Switch to this verified release and pause automatic updates?")
    if subprocess.run(["zenity", "--question", "--title=Confirm version", "--text=" + message]).returncode:
        return 0
    nonce = secrets.token_hex(12)
    if not v.queue(v.REQUEST, action + ":" + nonce):
        raise SystemExit("Please wait 30 seconds between version changes.")
    for _ in range(60):
        state = v.result(root)
        if state and state["nonce"] == nonce:
            ok = state["state"] == "done"
            subprocess.run(["zenity", "--info" if ok else "--error", "--title=BeatBox versions",
                            "--text=" + ("Version selected. Close and reopen BeatBox to play." if ok else "Version switch failed; check the existing version.")])
            return 0 if ok else 1
        time.sleep(1)
    raise SystemExit("Switch not confirmed. Check the installed release before restarting.")

if __name__ == "__main__":
    raise SystemExit(main())
