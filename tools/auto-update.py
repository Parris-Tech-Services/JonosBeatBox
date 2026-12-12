#!/usr/bin/env python3
"""Fetch a pinned BeatBox HTML revision and atomically stage it for installation."""
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import tempfile
from urllib.request import Request, urlopen

API = "https://api.github.com/repos/Parris-Tech-Services/JonosBeatBox"
RAW = "https://raw.githubusercontent.com/Parris-Tech-Services/JonosBeatBox"
MAX_BYTES = 2_000_000


def fetch(url):
    request = Request(url, headers={"User-Agent": "JonosBeatBox-updater", "Accept": "application/vnd.github+json"})
    with urlopen(request, timeout=20) as response:
        content = response.read(MAX_BYTES + 1)
    if len(content) > MAX_BYTES:
        raise ValueError("Response is too large")
    return content


def candidate(fetcher=fetch):
    commit = json.loads(fetcher(API + "/commits/main"))["sha"]
    if not re.fullmatch(r"[0-9a-f]{40}", commit):
        raise ValueError("Invalid commit")
    metadata = json.loads(fetcher(API + "/contents/index.html?ref=" + commit))
    expected = metadata["sha"]
    if not re.fullmatch(r"[0-9a-f]{40}", expected) or metadata.get("type") != "file":
        raise ValueError("Invalid file metadata")
    content = fetcher(RAW + "/" + commit + "/index.html")
    actual = hashlib.sha1(b"blob " + str(len(content)).encode() + b"\0" + content).hexdigest()
    if actual != expected:
        raise ValueError("Commit and downloaded content do not match")
    if b"<html" not in content.lower() or b"</html>" not in content.lower():
        raise ValueError("Incomplete HTML")
    return commit, content


def stage(directory, fetcher=fetch):
    commit, content = candidate(fetcher)
    directory = Path(directory)
    directory.mkdir(parents=True, exist_ok=True)
    destination = directory / (commit + ".html")
    descriptor, temporary = tempfile.mkstemp(prefix=".beatbox-", dir=directory)
    try:
        with os.fdopen(descriptor, "wb") as output:
            output.write(content)
            output.flush()
            os.fsync(output.fileno())
        os.chmod(temporary, 0o644)
        os.replace(temporary, destination)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)
    return destination


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: auto-update.py STAGING_DIRECTORY")
    try:
        print(stage(sys.argv[1]))
    except (OSError, KeyError, ValueError) as error:
        sys.exit("Update unavailable: " + str(error))
