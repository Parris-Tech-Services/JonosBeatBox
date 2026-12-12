#!/usr/bin/env python3
"""Fetch a pinned BeatBox HTML revision and atomically stage it for installation."""
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

REPOSITORY = "https://github.com/Parris-Tech-Services/JonosBeatBox.git"
MAX_BYTES = 2_000_000


def candidate(repository=REPOSITORY):
    with tempfile.TemporaryDirectory(prefix="beatbox-fetch-") as directory:
        environment = dict(os.environ, GIT_TERMINAL_PROMPT="0", GIT_CONFIG_NOSYSTEM="1")
        def git(*arguments):
            return subprocess.run(["git", "-C", directory, *arguments], env=environment,
                                  check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                  timeout=90).stdout
        git("init", "--bare", "--quiet")
        git("fetch", "--quiet", "--depth=1", "--no-tags", repository, "refs/heads/main")
        commit = git("rev-parse", "--verify", "FETCH_HEAD^{commit}").decode().strip()
        if not re.fullmatch(r"[0-9a-f]{40}", commit):
            raise ValueError("Invalid commit")
        size = int(git("cat-file", "-s", commit + ":index.html"))
        if size > MAX_BYTES:
            raise ValueError("Page is too large")
        content = git("show", commit + ":index.html")
    if b"<html" not in content.lower() or b"</html>" not in content.lower():
        raise ValueError("Incomplete HTML")
    return commit, content


def stage(directory, repository=REPOSITORY):
    commit, content = candidate(repository)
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
    except (OSError, subprocess.SubprocessError, ValueError) as error:
        sys.exit("Update unavailable: " + str(error))
