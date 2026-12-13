#!/usr/bin/env python3
"""Prepare a reviewed launcher candidate. Never edits the source or installed system."""
import argparse
from pathlib import Path

def integrate(source):
    if "VersionRoutes" in source:
        raise ValueError("Already integrated")
    def once(old, new):
        nonlocal source
        if source.count(old) != 1:
            raise ValueError("Unexpected launcher source: " + old)
        source = source.replace(old, new, 1)
    once("import functools\n", "import functools\nimport importlib.util\n")
    once("class Handler(http.server.SimpleHTTPRequestHandler):", "class BaseHandler(http.server.SimpleHTTPRequestHandler):")
    once("connect-src 'none'", "connect-src 'self'")
    once("\ndef main():", """
def _load_update_helper(name):
    spec = importlib.util.spec_from_file_location(name, pathlib.Path("/usr/local/libexec/jonos-beatbox") / (name + ".py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

_update_bridge = _load_update_helper("update-status")
_version_bridge = _load_update_helper("version-switch")
_update_engine = _load_update_helper("auto-update")

class Handler(_version_bridge.VersionRoutes, _update_bridge.UpdateRoutes, BaseHandler):
    version_updater = _update_engine

def main():""")
    compile(source, "launch-candidate.py", "exec")
    return source

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("source", type=Path)
    p.add_argument("output", type=Path)
    args = p.parse_args()
    if args.source.resolve() == args.output.resolve():
        raise SystemExit("Use a distinct candidate output")
    result = integrate(args.source.read_text())
    with args.output.open("x") as f:
        f.write(result)
    print("Candidate generated; review before installing:", args.output)

if __name__ == "__main__":
    main()
