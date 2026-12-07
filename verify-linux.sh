#!/usr/bin/env bash
# Read-only preflight; run from any directory, without sudo.
set -euo pipefail
cd -- "$(dirname -- "$0")"
bash -n setup-linux.sh
bash -n preflight-linux.sh
python3 - <<'PY'
import pathlib, re, subprocess, tempfile, ast, xml.etree.ElementTree as ET
s=pathlib.Path("setup-linux.sh").read_text()
for name, delimiter in [("launch.py","PY"),("desktop-session.sh","SH"),("wallpaper.svg","SVG")]:
    m=re.search(r'cat > "\$tmp/'+re.escape(name)+r'" <<\x27'+delimiter+r'\x27\n(.*?)\n'+delimiter+r'\n',s,re.S)
    assert m, name
    body=m.group(1)
    if name.endswith(".py"):
        ast.parse(body)
    elif name.endswith(".sh"):
        subprocess.run(["bash","-n"],input=body,text=True,check=True)
    else:
        ET.fromstring(body)
    print("PASS:",name)
assert '("127.0.0.1", PORT)' in s
assert 'sudo -u "$TARGET" install' in s
assert pathlib.Path("index.html").is_file()
print("PASS: local binding, user-owned shortcuts and app presence")
PY
echo "Preflight passed. No system files changed."
