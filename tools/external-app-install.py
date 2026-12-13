#!/usr/bin/env python3
"""Prepare optional web apps in an explicit NEW directory; never install or execute them."""
import argparse
import hashlib
import json
import platform
import shutil
import tempfile
import urllib.request
from pathlib import Path

# Fixed immutable upstream revisions and exact Git blob IDs. No URL supplied by UI.
APPS = {
    "sticklab": ("Herby9000/sticklab", "3b861269e9dba9020de07d244f49da9e8b349793", "", {
        "README.md":"a7c6c034fa670e526890187e6487f363a6fb5057",
        "index.html":"3c384a6281fea2e99a915fbde23e50f8a5102d0c",
        "styles.css":"2b25f0f3e06d7212bfa069723270f2c1e69727ff",
        "site.webmanifest":"2f079bdd8964cdf5004455e962967712643f43c2",
        "sw.js":"0b93e50f0abf73c1ee6c9bb05741d5c6b1c202fd",
        "src/app.js":"2f640dd7b5b463ecc909159d92faef904178b81e",
        "src/audio.js":"1c58ac0288c8da2069986b03991a30726eedbd02",
        "src/rudiments.js":"6d5418cadcb681bf63b4f9d4800abecb0d4ac4df",
        "src/rhythm.js":"c77c591df0e60094f919373aded41cc9963ab406",
        "src/storage.js":"bf05c023973a637a6976869c2dc63b003fb51ffe",
        "src/workouts.js":"a82f27af42ff7d0ea0460d0eae7cb87141d5f91b",
        "src/analyzer.js":"7ec96b86862560ff0f0124d7437526dda110607f",
        "src/progress.js":"80a49c6fea66a1745e9e5fdac194b06a69ef17dc",
        "src/backup.js":"9968f6be4c0d90be8300ee15233e46839a46b638",
        "src/pwa.js":"54535824c6bac19f1c51ee253104ed0d5b599177",
        "assets/logo.svg":"68f269593759d6d7b205632aa3eec5fb20ddae25",
        "assets/icon-master.svg":"2bb3f1005642821f384ad6de0cf9e8275cae6bb6",
        "assets/apple-touch-icon.png":"974bbd7f0385b741977862219a4243039736802c",
        "assets/icons/icon-192.png":"fed68537acb8ef57bf5f3888536bbdc8572a019e",
        "assets/icons/icon-512.png":"48f8b15b58f893c2db8230231f342b3a446699e9",
    }),
    "beatsense": ("heditrigui/beatsense", "431e64f7c9ee8e37661be8dec00fec734f995003", "docs/", {
        "../LICENSE":"7be49e2c89ef9aeb51055e0f3a87905816d59197",
        "index.html":"cd807bdffddf6e6cbd5e31104f250bd585c8c221",
        "tempo.js":"6c98e07bd6c22eb25c115d38f661604565dd9844",
        "key.js":"5dc91db167bee7ce0911de3d8ef0b48e42fb4294",
        "track.js":"119a0251b4ab87d80bf43b639b6c4ed2acbfd471",
        "midi.js":"ab20b7e5b8033a89cdda3a8bbd1608725dfeb97b",
        "manifest.webmanifest":"42ffcda8d138a9c377db026916ccac4537328108",
        "sw.js":"0a333bd10aa8ca83af676c5aaee86b310a057c70",
        "icon.svg":"e1b3f71cb0ebd27aab13dc042065c926f0b61930",
        "icon-192.png":"2627c6aeb6b24c825e2d9ae616b5fc86c44feceb",
        "icon-512.png":"1fff1a97366b1d29cd0af75814da6d8840fb49f8",
    }),
    "drumcraft": ("indjoov/drumcraft", "ba55a44b7c295aa387bf63b46fe31a734c17ad71", "", {
        "LICENSE":"02fac931aa4897f6fa6f1844182fdde34d26bccd",
        "README.md":"6f9923c9c187f00cf18b48499fe017962b39b7be",
        "index.html":"342b9fc0676bd70344188abd5368ffe9b844e3e5",
        "package.json":"be963781e104254c8d2aebc00c05bd6185c6eb81",
        "package-lock.json":"6d79ec7974463b2cd73257283ce5d52d287989c0",
        "vite.config.js":"b63f042b212e1b4f75a452f8433abc28277ed1cc",
        "eslint.config.js":"4fa125da29e01fa85529cfa06a83a7c0ce240d55",
        "src/App.jsx":"ce433470a9a2aac6859174135e0e5d032a30958b",
        "src/main.jsx":"b9a1a6deac8775b5598874b2bc3c7971d82cf211",
        "src/index.css":"08a3ac9e1e5c44ce374f782d7c4fa3aa70e4c1ff",
        "src/drumcraft-tuner.jsx":"082e61ed2b5975872d020d05aa39d6b1ca2aefd9",
        "src/assets/react.svg":"6c87de9bb3358469122cc991d5cf578927246184",
        "public/vite.svg":"e7b8dfb1b2a60bd50538bec9f876511b9cac21e3",
    }),
}
MAX_FILE = 2 * 1024 * 1024
def blob_id(data):
    return hashlib.sha1(("blob %d\0" % len(data)).encode()+data).hexdigest()

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise ValueError("Unexpected upstream redirect")

def download(url):
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
    with opener.open(url, timeout=15) as response:
        data = response.read(MAX_FILE+1)
    if len(data)>MAX_FILE:
        raise ValueError("Oversized upstream file")
    return data

def plan(app):
    repo, revision, prefix, files = APPS[app]
    return {"id":app, "source":repo, "revision":revision, "state":"staged-not-verified",
            "files":len(files), "build_required":app=="drumcraft", "runtime_dependencies":["Firefox", "loopback static server"],
            "licence_review":"required before redistribution or enablement"}

def stage(app, dest, fetch=download):
    repo, revision, prefix, files = APPS[app]
    dest=Path(dest)
    if dest.exists() or dest.is_symlink():
        raise FileExistsError(dest)
    if not dest.parent.is_dir():
        raise ValueError("Destination parent must already exist")
    if shutil.disk_usage(dest.parent).free < len(files)*MAX_FILE+1024*1024:
        raise OSError("Insufficient free space")
    work=Path(tempfile.mkdtemp(prefix=".external-app-",dir=dest.parent))
    published=False
    try:
        manifest=plan(app)
        manifest["sha256"]={}
        for name, expected in files.items():
            source="LICENSE" if name=="../LICENSE" else prefix+name
            local="LICENSE" if name=="../LICENSE" else name
            target=work/local
            data=fetch("https://raw.githubusercontent.com/"+repo+"/"+revision+"/"+source)
            if len(data)>MAX_FILE or blob_id(data)!=expected:
                raise ValueError("Upstream integrity mismatch: "+source)
            target.parent.mkdir(parents=True,exist_ok=True)
            target.write_bytes(data)
            manifest["sha256"][local]=hashlib.sha256(data).hexdigest()
        (work/"beatbox-stage.json").write_text(json.dumps(manifest,indent=2)+"\n")
        # Reserve destination atomically, never replace an existing installation.
        dest.mkdir(mode=0o700)
        published=True
        for child in work.iterdir():
            child.rename(dest/child.name)
        return manifest
    except BaseException:
        if published:
            shutil.rmtree(dest)
        raise
    finally:
        shutil.rmtree(work)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("app",choices=APPS)
    p.add_argument("--stage",type=Path,help="explicit new destination (default is dry-run)")
    args=p.parse_args()
    if args.stage is None:
        print(json.dumps(plan(args.app),indent=2))
        return
    if platform.machine() not in ("x86_64","AMD64"):
        p.error("This C260 staging recipe targets x86-64")
    import os
    if os.geteuid()==0:
        p.error("Stage as an ordinary user, not root")
    print(json.dumps(stage(args.app,args.stage),indent=2))
if __name__=="__main__":
    main()
