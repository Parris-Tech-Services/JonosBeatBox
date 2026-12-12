#!/usr/bin/env python3
"""Prepare a stable app release manifest from an immutable, integrated Git commit.
Run as a normal user. Does not push, install or execute downloaded code.
"""
import argparse
import hashlib
import json
import re
import subprocess
from pathlib import Path

ASSETS = ("index.html", "drum-tutor.html", "beat-lab.html")
MAX_ASSET = 2 * 1024 * 1024
CHANNEL = Path("updates/stable.json")

def git(*args):
    return subprocess.check_output(["git", *args], stderr=subprocess.PIPE)

def manifest(commit, sequence, assets, evidence):
    if not re.fullmatch(r"[0-9a-f]{40}", commit):
        raise ValueError("Expected an immutable full Git commit")
    if type(sequence) is not int or not 1 <= sequence <= 2**53-1:
        raise ValueError("Invalid release sequence")
    if set(assets) != set(ASSETS):
        raise ValueError("Exactly the allowlisted app assets are required")
    if not evidence.strip():
        raise ValueError("Release test evidence is mandatory")
    files = {}
    for name, data in sorted(assets.items()):
        if not 0 < len(data) <= MAX_ASSET:
            raise ValueError("Unexpected asset size: " + name)
        if not data.lstrip().lower().startswith(b"<!doctype html>"):
            raise ValueError("Not an HTML app: " + name)
        files[name] = {"sha256": hashlib.sha256(data).hexdigest(), "size": len(data)}
    return {"schema": 1, "sequence": sequence, "commit": commit, "files": files,
            "evidence": evidence.strip()}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--commit", required=True)
    parser.add_argument("--sequence", required=True, type=int)
    parser.add_argument("--evidence", required=True, help="Public-safe test/release note reference")
    parser.add_argument("--write", action="store_true", help="Write updates/stable.json; otherwise print a preview")
    args = parser.parse_args()
    if not re.fullmatch(r"[0-9a-f]{40}", args.commit):
        parser.error("--commit must be a full immutable SHA")
    root = Path(git("rev-parse", "--show-toplevel").decode().strip())
    if Path.cwd().resolve() != root:
        parser.error("Run from repository root")
    # Fetch explicitly before publication. Never trust a stale local integration branch.
    subprocess.run(["git", "fetch", "origin", "main"], check=True)
    subprocess.run(["git", "merge-base", "--is-ancestor", args.commit, "origin/main"], check=True)
    if git("status", "--porcelain").strip():
        parser.error("Use a clean worktree before preparing a release")
    try:
        previous = json.loads(git("show", "origin/main:updates/stable.json"))
    except subprocess.CalledProcessError:
        # Missing channel is allowed only for a first release.
        listing = git("ls-tree", "-r", "origin/main", "--", str(CHANNEL))
        if listing.strip():
            raise
        previous = {"sequence": 0}
    if args.sequence <= previous["sequence"]:
        parser.error("Release sequence must increase (including after a rollback)")
    assets = {name: git("show", f"{args.commit}:{name}") for name in ASSETS}
    result = manifest(args.commit, args.sequence, assets, args.evidence)
    encoded = json.dumps(result, indent=2, sort_keys=True) + "\n"
    if args.write:
        CHANNEL.parent.mkdir(exist_ok=True)
        temp = CHANNEL.with_suffix(".json.tmp")
        with temp.open("x", encoding="utf-8") as handle:
            handle.write(encoded)
        temp.replace(CHANNEL)
        print("Manifest prepared. Review and commit it only after release tests pass.")
    else:
        print(encoded, end="")

if __name__ == "__main__":
    main()
