#!/usr/bin/env python3
"""Build/verify a deterministic, offline source recovery kit from a tracked commit.
No network, installation, account changes, extraction or disk-device operations.
"""
import argparse
import gzip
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
MAX_ARCHIVE = MAX_TOTAL + 8 * 1024 * 1024
MAX_MEMBERS = 4096
ALLOWED_ROOT = {"AGENTS.md","README.md","Launch-BeatBox.cmd","index.html","drum-tutor.html","beat-lab.html","audio-detector.js","audio-setup.sh","beatbox-x-bg.sh","splash.py","go.sh","install.sh","install-offline.sh","setup-linux.sh","preflight-linux.sh","diagnose-linux.sh","uninstall-linux.sh","update-offline.sh","verify-linux.sh"}
ALLOWED_DIR = {"assets","docs","modules","plymouth","tools","tests","updates"}
REQUIRED = {"index.html","drum-tutor.html","beat-lab.html","setup-linux.sh","install-offline.sh","preflight-linux.sh","verify-linux.sh","audio-setup.sh","beatbox-x-bg.sh","splash.py","assets/Jonos-BeatBox-Wallpaper.png","docs/RECOVERY.md"}
META = {"SHA256SUMS","RECOVERY-MANIFEST.json"}

def git(root,*args):
    return subprocess.check_output(["git","-C",str(root),*args])

def allowed(name):
    p=PurePosixPath(name)
    return (not p.is_absolute() and str(p)==name and len(p.parts)>0
            and all(x not in (".","..") and not x.startswith(".") for x in p.parts)
            and (name in ALLOWED_ROOT or (len(p.parts)>1 and p.parts[0] in ALLOWED_DIR))
            and not re.search(r"(?i)(?:^|/)(?:credentials|secrets|private|node_modules|__pycache__)(?:/|$)|\.(?:env|key|pem|log|bak|sqlite|zip|tar|gz)$",name)
            and "\\" not in name and not any(ord(c)<32 or ord(c)==127 for c in name))

def snapshot(root,commit):
    if not re.fullmatch(r"[0-9a-f]{40}",commit):
        raise ValueError("Use a full immutable Git commit SHA")
    if git(root,"cat-file","-t",commit).strip()!=b"commit":
        raise ValueError("Not a Git commit")
    files={};total=0
    for item in git(root,"ls-tree","-r","-z",commit).split(b"\0"):
        if not item: continue
        meta,raw=item.split(b"\t",1)
        mode,kind,sha=meta.decode().split()
        name=raw.decode("utf-8")
        if not allowed(name): continue
        if kind!="blob" or mode not in ("100644","100755"):
            raise ValueError("Unexpected file type: "+name)
        size=int(git(root,"cat-file","-s",sha))
        if size>MAX_FILE or total+size>MAX_TOTAL or len(files)>=MAX_MEMBERS-2:
            raise ValueError("Recovery bundle size limit")
        data=git(root,"cat-file","blob",sha)
        files[name]=(data,0o755 if mode=="100755" else 0o644)
        total+=size
    if not REQUIRED.issubset(files): raise ValueError("Missing recovery files")
    return files

def digest(data):
    return hashlib.sha256(data).hexdigest()

def archive_digest(file):
    file.seek(0)
    h=hashlib.sha256();total=0
    for chunk in iter(lambda:file.read(1024*1024),b""):
        total+=len(chunk)
        if total>MAX_ARCHIVE: raise ValueError("Compressed archive too large")
        h.update(chunk)
    file.seek(0)
    return h.hexdigest()

def strict_object(pairs):
    result={}
    for k,v in pairs:
        if k in result: raise ValueError("Duplicate manifest key")
        result[k]=v
    return result

def build(root,commit,output):
    files=snapshot(root,commit)
    sums="".join(digest(b)+"  ./"+n+"\n" for n,(b,m) in sorted(files.items()))
    files["SHA256SUMS"]=(sums.encode(),0o644)
    manifest={"schema":2,"commit":commit,"files":{n:{"size":len(b),"sha256":digest(b),"mode":m} for n,(b,m) in sorted(files.items())}}
    files["RECOVERY-MANIFEST.json"]=(json.dumps(manifest,indent=2,sort_keys=True).encode(),0o644)
    output=Path(output)
    if os.path.lexists(output): raise FileExistsError(output)
    with tempfile.NamedTemporaryFile(dir=output.parent,delete=False) as f: temp=Path(f.name)
    try:
        with temp.open("wb") as raw:
            with gzip.GzipFile(filename="",mode="wb",fileobj=raw,mtime=0) as zipped:
                with tarfile.open(fileobj=zipped,mode="w|",format=tarfile.PAX_FORMAT) as tar:
                    for name,(data,mode) in sorted(files.items()):
                        info=tarfile.TarInfo("bundle/"+name)
                        info.size=len(data);info.mode=mode;info.mtime=0
                        tar.addfile(info,io.BytesIO(data))
            raw.flush();os.fsync(raw.fileno())
        verify(temp,expected_commit=commit)
        with temp.open("rb") as f: checksum=archive_digest(f)
        os.link(temp,output)
    finally: temp.unlink(missing_ok=True)
    return checksum

def verify(archive,expected_sha256=None,expected_commit=None):
    if expected_sha256 is not None and not re.fullmatch(r"[0-9a-f]{64}",expected_sha256):
        raise ValueError("Expected archive SHA256 must be lowercase hexadecimal")
    if expected_commit is not None and not re.fullmatch(r"[0-9a-f]{40}",expected_commit):
        raise ValueError("Expected commit must be a full lowercase Git SHA")
    files={};modes={};total=0
    with Path(archive).open("rb") as raw:
        checksum=archive_digest(raw)
        if expected_sha256 is not None and checksum!=expected_sha256:
            raise ValueError("External archive checksum mismatch")
        with tarfile.open(fileobj=raw,mode="r|gz") as tar:
            for m in tar:
                if not m.name.startswith("bundle/"): raise ValueError("Unexpected archive prefix")
                n=m.name[7:]
                if (m.type not in (tarfile.REGTYPE,tarfile.AREGTYPE) or m.issparse() or n in files
                        or not (allowed(n) or n in META) or m.mode not in (0o644,0o755)
                        or (n in META and m.mode!=0o644)):
                    raise ValueError("Unsafe archive member")
                total+=m.size
                if m.size<0 or m.size>MAX_FILE or total>MAX_TOTAL or len(files)>=MAX_MEMBERS:
                    raise ValueError("Archive too large")
                data=tar.extractfile(m).read()
                if len(data)!=m.size: raise ValueError("Truncated archive member")
                files[n]=data;modes[n]=m.mode
    if not META.issubset(files): raise ValueError("Missing recovery metadata")
    # Reject a file that would need to be a directory during extraction.
    for name in files:
        if any(str(parent) in files for parent in PurePosixPath(name).parents):
            raise ValueError("Conflicting archive paths")
    manifest=json.loads(files.pop("RECOVERY-MANIFEST.json"),object_pairs_hook=strict_object)
    if not isinstance(manifest,dict) or type(manifest.get("schema")) is not int or manifest["schema"] not in (1,2) or not isinstance(manifest.get("commit"),str) or not re.fullmatch(r"[0-9a-f]{40}",manifest["commit"]):
        raise ValueError("Invalid recovery manifest")
    if expected_commit is not None and manifest["commit"]!=expected_commit:
        raise ValueError("Unexpected recovery commit")
    actual={n:{"size":len(b),"sha256":digest(b)} for n,b in sorted(files.items())}
    if manifest["schema"]==2:
        for n in actual: actual[n]["mode"]=modes[n]
    if actual!=manifest.get("files") or not REQUIRED.issubset(files):
        raise ValueError("Archive integrity mismatch")
    sums="".join(digest(b)+"  ./"+n+"\n" for n,b in sorted(files.items()) if n!="SHA256SUMS")
    if files["SHA256SUMS"]!=sums.encode(): raise ValueError("Installer checksum mismatch")
    return manifest

def main():
    p=argparse.ArgumentParser(description=__doc__)
    sub=p.add_subparsers(dest="action",required=True)
    b=sub.add_parser("build");b.add_argument("commit");b.add_argument("archive",type=Path);b.add_argument("--repo",type=Path,default=Path(__file__).resolve().parents[1])
    v=sub.add_parser("verify");v.add_argument("archive",type=Path);v.add_argument("--expected-sha256");v.add_argument("--expected-commit")
    a=p.parse_args()
    if a.action=="build": print("SHA256",build(a.repo,a.commit,a.archive))
    else:
        m=verify(a.archive,a.expected_sha256,a.expected_commit);print("Verified",m["commit"],len(m["files"]),"files")
if __name__=="__main__": main()
