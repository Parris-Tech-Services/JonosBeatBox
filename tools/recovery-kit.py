#!/usr/bin/env python3
"""Build/verify an offline source recovery kit from an explicit tracked commit.
No network, installation, account changes, or disk-device operations.
"""
import argparse
import hashlib
import io
import json
import os
import re
import subprocess
import tarfile
import tempfile
from pathlib import Path, PurePosixPath

MAX_FILE = 32 * 1024 * 1024
MAX_TOTAL = 128 * 1024 * 1024
ALLOWED_ROOT = {"AGENTS.md","README.md","Launch-BeatBox.cmd","index.html","drum-tutor.html","beat-lab.html","audio-detector.js","go.sh","install.sh","install-offline.sh","setup-linux.sh","preflight-linux.sh","diagnose-linux.sh","uninstall-linux.sh","update-offline.sh","verify-linux.sh"}
ALLOWED_DIR = {"assets","docs","modules","plymouth","tools","tests","updates"}
REQUIRED = {"index.html","setup-linux.sh","install-offline.sh","docs/RECOVERY.md"}

def git(root,*args):
    return subprocess.check_output(["git","-C",str(root),*args])

def allowed(name):
    p=PurePosixPath(name)
    return (not p.is_absolute() and str(p)==name and len(p.parts)>0
            and all(x not in (".","..") and not x.startswith(".") for x in p.parts)
            and (name in ALLOWED_ROOT or (len(p.parts)>1 and p.parts[0] in ALLOWED_DIR))
            and not re.search(r"(?i)(?:^|/)(?:credentials|secrets|private|node_modules|__pycache__)(?:/|$)|\.(?:env|key|pem|log|bak|sqlite|zip|tar|gz)$",name)
            and "\\" not in name and not any(ord(c)<32 for c in name))

def snapshot(root,commit):
    if not re.fullmatch(r"[0-9a-f]{40}",commit):
        raise ValueError("Use a full immutable Git commit SHA")
    files={}
    total=0
    for item in git(root,"ls-tree","-r","-z",commit).split(b"\0"):
        if not item: continue
        meta,raw=item.split(b"\t",1)
        mode,kind,sha=meta.decode().split()
        name=raw.decode("utf-8")
        if not allowed(name): continue
        if kind!="blob" or mode not in ("100644","100755"):
            raise ValueError("Unexpected file type: "+name)
        size=int(git(root,"cat-file","-s",sha))
        if size>MAX_FILE or total+size>MAX_TOTAL:
            raise ValueError("Recovery bundle size limit")
        data=git(root,"cat-file","blob",sha)
        files[name]=(data,0o755 if mode=="100755" else 0o644)
        total+=size
    if not REQUIRED.issubset(files): raise ValueError("Missing recovery files")
    return files

def digest(data):
    return hashlib.sha256(data).hexdigest()

def build(root,commit,output):
    files=snapshot(root,commit)
    # Original installer expects SHA256SUMS and a bundle directory.
    sums="".join(digest(b)+"  ./"+n+"\n" for n,(b,m) in sorted(files.items()))
    files["SHA256SUMS"]=(sums.encode(),0o644)
    manifest={"schema":1,"commit":commit,"files":{n:{"size":len(b),"sha256":digest(b)} for n,(b,m) in sorted(files.items())}}
    files["RECOVERY-MANIFEST.json"]=(json.dumps(manifest,indent=2,sort_keys=True).encode(),0o644)
    output=Path(output)
    if output.exists(): raise FileExistsError(output)
    with tempfile.NamedTemporaryFile(dir=output.parent,delete=False) as f: temp=Path(f.name)
    try:
        with tarfile.open(temp,"w:gz") as tar:
            for name,(data,mode) in sorted(files.items()):
                info=tarfile.TarInfo("bundle/"+name)
                info.size=len(data);info.mode=mode;info.mtime=0
                tar.addfile(info,io.BytesIO(data))
        verify(temp)
        os.link(temp,output)
    finally: temp.unlink(missing_ok=True)
    return digest(output.read_bytes())

def verify(archive):
    files={};total=0
    with tarfile.open(archive,"r:gz") as tar:
        for m in tar:
            name=m.name
            if not name.startswith("bundle/"): raise ValueError("Unexpected archive prefix")
            n=name[7:]
            if not m.isfile() or n in files or not (allowed(n) or n in ("SHA256SUMS","RECOVERY-MANIFEST.json")):
                raise ValueError("Unsafe archive member")
            total+=m.size
            if m.size>MAX_FILE or total>MAX_TOTAL: raise ValueError("Archive too large")
            files[n]=tar.extractfile(m).read()
    manifest=json.loads(files.pop("RECOVERY-MANIFEST.json"))
    if manifest.get("schema")!=1 or not re.fullmatch(r"[0-9a-f]{40}",manifest.get("commit","")):
        raise ValueError("Invalid recovery manifest")
    actual={n:{"size":len(b),"sha256":digest(b)} for n,b in sorted(files.items())}
    if actual!=manifest.get("files") or not REQUIRED.issubset(files):
        raise ValueError("Archive integrity mismatch")
    sums="".join(digest(b)+"  ./"+n+"\n" for n,b in sorted(files.items()) if n!="SHA256SUMS")
    if files["SHA256SUMS"]!=sums.encode(): raise ValueError("Installer checksum mismatch")
    return manifest

def main():
    p=argparse.ArgumentParser(description=__doc__)
    sub=p.add_subparsers(dest="action",required=True)
    b=sub.add_parser("build");b.add_argument("commit");b.add_argument("archive",type=Path);b.add_argument("--repo",type=Path,default=Path(__file__).resolve().parents[1])
    v=sub.add_parser("verify");v.add_argument("archive",type=Path)
    a=p.parse_args()
    if a.action=="build": print("SHA256",build(a.repo,a.commit,a.archive))
    else:
        m=verify(a.archive);print("Verified",m["commit"],len(m["files"]),"files")
if __name__=="__main__": main()
