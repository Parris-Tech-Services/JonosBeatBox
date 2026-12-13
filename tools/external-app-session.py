#!/usr/bin/env python3
"""Reviewed-candidate external web app session. Run only as kiosk user, never root.
Separate origin/profile, fixed paths and return control. Not an OS sandbox.
"""
import argparse
import importlib.util
import http.server
import json
import mimetypes
import os
import pathlib
from pathlib import Path
import re
import secrets
import signal
import stat
import subprocess
import threading
from urllib.parse import urlsplit, unquote

ROOT=Path("/opt/jonos-beatbox/external-apps")
APPS={"sticklab":(8771,"/"),"beatsense":(8772,"/"),"drumcraft":(8773,"/drumcraft/")}
FIREFOX="/usr/bin/firefox"
CSP="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'"
ASSET_EXT={".html",".js",".css",".png",".svg",".webmanifest",".ico",".woff2",".jpg",".webp",".json"}
def trusted(path):
    for p in (path,*path.parents):
        st=p.lstat()
        if st.st_uid!=0 or st.st_mode&0o022 or stat.S_ISLNK(st.st_mode):
            return False
        if p!=path and not stat.S_ISDIR(st.st_mode):
            return False
    return stat.S_ISREG(path.lstat().st_mode)
def files_for(root):
    result={}
    for p in root.rglob("*"):
        if p.is_file() and p.suffix.lower() in ASSET_EXT:
            if not trusted(p):raise PermissionError("Untrusted app file")
            if p.stat().st_size>8*1024*1024:raise ValueError("Oversized app asset")
            name=p.relative_to(root).as_posix()
            # Stage manifests and review metadata are not served.
            if name in ("beatbox-stage.json","upstream-stage.json"):continue
            result[name]=p
    if "index.html" not in result:raise ValueError("No reviewed entry page")
    return result
def profile_for(app,home=None):
    if app not in APPS:raise ValueError("Unknown app")
    base=(Path.home() if home is None else Path(home))/".local/share/jonos-beatbox/external-profiles"
    p=base/app
    p.mkdir(mode=0o700,parents=True,exist_ok=True)
    for q in (p,base,base.parent,base.parent.parent):
        s=q.lstat()
        if not stat.S_ISDIR(s.st_mode) or stat.S_ISLNK(s.st_mode) or s.st_uid!=os.getuid() or s.st_mode&0o022:
            raise PermissionError("Unsafe profile directory")
    if p.stat().st_mode&0o077:raise PermissionError("Profile not private")
    prefs={
        "browser.shell.checkDefaultBrowser":False,"browser.startup.page":0,
        "browser.startup.homepage_override.mstone":"ignore","browser.sessionstore.resume_from_crash":False,
        "browser.sessionstore.max_resumed_crashes":0,"browser.tabs.warnOnClose":False,
        "browser.newtabpage.enabled":False,"browser.policies.runOncePerModification":False,
        "network.proxy.type":1,"network.proxy.http":"127.0.0.1","network.proxy.http_port":9,
        "network.proxy.ssl":"127.0.0.1","network.proxy.ssl_port":9,
        "network.proxy.no_proxies_on":"127.0.0.1","network.trr.mode":5,
        "network.prefetch-next":False,"network.dns.disablePrefetch":True,
        "network.http.speculative-parallel-limit":0,"toolkit.telemetry.enabled":False,
        "datareporting.healthreport.uploadEnabled":False,
        "media.peerconnection.enabled":False,"browser.safebrowsing.downloads.remote.enabled":False
    }
    # Firefox profiles are ordinary-user data. Replace only this reviewed prefs file.
    temp=p/(".beatbox-prefs-"+secrets.token_hex(8))
    with temp.open("x") as f:
        for k,v in prefs.items():f.write("user_pref("+json.dumps(k)+", "+json.dumps(v)+");\n")
    os.chmod(temp,0o600)
    os.replace(temp,p/"user.js")
    return p

def local_html(data,origin,token):
    # Add a fixed return control; do not modify the upstream source on disk.
    text=data.decode("utf-8")
    script="""<script>(()=>{const b=document.createElement('button');b.type='button';b.textContent='← Return to BeatBox';b.id='bb-external-return';b.style.cssText='position:fixed;top:8px;right:8px;z-index:2147483647;padding:12px;background:#18233a;color:#fff;border:1px solid #aabbd0;border-radius:8px;font:600 15px system-ui';document.body.append(b);b.onclick=async()=>{b.disabled=true;try{const r=await fetch('/__return',{method:'POST',headers:{'X-BeatBox-Return':TOKEN}});if(!r.ok)throw Error();}catch{b.disabled=false;b.textContent='Retry return to BeatBox'}};document.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();b.click()}},true);document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(a){try{const u=new URL(a.href,location.href);if(u.origin!==location.origin){e.preventDefault();e.stopImmediatePropagation()}}catch{e.preventDefault()}}},true);})();</script>""".replace("TOKEN",json.dumps(token))
    if "</body>" not in text.lower():raise ValueError("No closing body tag")
    i=text.lower().rindex("</body>")
    return (text[:i]+script+text[i:]).encode()

def make_handler(files,prefix,origin,token,finished):
    host=urlsplit(origin).netloc
    class Handler(http.server.BaseHTTPRequestHandler):
        def log_message(self,*args):pass
        def valid_host(self):return self.client_address[0]=="127.0.0.1" and self.headers.get_all("Host")==[host]
        def headers_for(self,code,mime,n):
            self.send_response(code);self.send_header("Content-Type",mime)
            self.send_header("Content-Length",str(n));self.send_header("Cache-Control","no-store")
            self.send_header("Content-Security-Policy",CSP);self.send_header("X-Content-Type-Options","nosniff")
            self.send_header("Referrer-Policy","no-referrer");self.send_header("Permissions-Policy","microphone=(self), camera=(), geolocation=()")
            self.end_headers()
        def do_GET(self):
            if not self.valid_host():self.send_error(403);return
            try:
                u=urlsplit(self.path)
                if u.scheme or u.netloc or not u.path.startswith(prefix):raise ValueError()
                name=unquote(u.path[len(prefix):]) or "index.html"
                if name not in files:raise ValueError()
                data=files[name].read_bytes()
                if name=="index.html":data=local_html(data,origin,token)
                mime=mimetypes.guess_type(name)[0] or "application/octet-stream"
                self.headers_for(200,mime,len(data));self.wfile.write(data)
            except (OSError,ValueError,UnicodeError):self.send_error(404)
        def do_POST(self):
            if not self.valid_host() or self.path!="/__return" or self.headers.get_all("Origin")!=[origin] or self.headers.get_all("X-BeatBox-Return")!=[token] or self.headers.get("Transfer-Encoding") or self.headers.get("Content-Length") not in (None,"0"):
                self.send_error(403);return
            self.headers_for(200,"text/plain",2);self.wfile.write(b"OK");self.wfile.flush()
            finished.set()
    return Handler

def run(app):
    if os.geteuid()==0:raise PermissionError("Run as kiosk user")
    port,prefix=APPS[app];origin="http://127.0.0.1:"+str(port)
    files=files_for(ROOT/app)
    profile=profile_for(app)
    finished=threading.Event()
    token=secrets.token_urlsafe(32)
    # Fixed port is intentionally not reused if occupied; broker then fails closed.
    server=http.server.ThreadingHTTPServer(("127.0.0.1",port),make_handler(files,prefix,origin,token,finished))
    server.daemon_threads=True
    worker=threading.Thread(target=server.serve_forever,daemon=True)
    worker.start()
    for sig in (signal.SIGTERM,signal.SIGINT):signal.signal(sig,lambda *_:finished.set())
    proc=None
    try:
        proc=subprocess.Popen([FIREFOX,"--no-remote","--new-instance","--profile",str(profile),"--kiosk",origin+prefix],shell=False,stdin=subprocess.DEVNULL)
        while not finished.wait(.2):
            if proc.poll() is not None:break
        if proc.poll() is None:
            proc.terminate()
            try:proc.wait(timeout=5)
            except subprocess.TimeoutExpired:proc.kill();proc.wait(timeout=5)
        return proc.returncode or 0
    finally:
        server.shutdown();server.server_close();worker.join(timeout=2)
        # Do not signal unrelated processes. A surviving descendant in the
        # broker's group keeps its session uncertain; require device review.
        if proc and proc.poll() is None:proc.terminate()

def make_kiosk_handler(base,broker_module,marker,legacy_marker=Path("/tmp/jonos-external-session.pid")):
    """Wrap the reviewed installed launcher handler, not the legacy installer.
    Caller must preserve existing routes and connect-src 'self'. Never mount on LAN.
    """
    marker=Path(marker)
    parent=marker.parent
    parent.mkdir(parents=True,mode=0o700,exist_ok=True)
    st=parent.lstat()
    if stat.S_ISLNK(st.st_mode) or not stat.S_ISDIR(st.st_mode) or st.st_uid!=os.getuid() or st.st_mode&0o077:
        raise PermissionError("Unsafe session marker directory")
    if os.geteuid()==0:raise PermissionError("Unprivileged kiosk required")
    broker=broker_module.Broker(marker)
    # Old unauthenticated launcher sessions require owner reconciliation.
    legacy=Path(legacy_marker)
    if legacy.exists() or legacy.is_symlink():broker.blocked=True
    token=secrets.token_urlsafe(32)
    class KioskHandler(broker_module.ExternalRoutes,base):
        external_broker=broker
        external_token=token
        def _legacy_route(self):
            route=unquote(urlsplit(self.path).path)
            return route.startswith("/external-apps/") or route.startswith("/external-app/")
        def do_POST(self):
            if self._legacy_route() and self.path not in broker_module.ROUTES:self.send_error(405);return
            return super().do_POST()
        def do_HEAD(self):
            if self._legacy_route():self.send_error(405);return
            return super().do_HEAD()
        def do_GET(self):
            if self._legacy_route():self.send_error(405);return
            route=urlsplit(self.path).path
            if route not in ("/","/index.html","/beat-lab.html","/drum-tutor.html"):
                return super().do_GET()
            if self.client_address[0]!="127.0.0.1" or self.headers.get_all("Host")!=[broker_module.HOST] or self.headers.get("Sec-Fetch-Site") not in (None,"same-origin","none"):
                self.send_error(403);return
            state=broker.handle("status",{"operation":None})["state"]
            if route in ("/beat-lab.html","/drum-tutor.html"):
                if state!="idle":
                    self.send_error(409,"Return to BeatBox from the active external app first");return
                return super().do_GET()
            # Only add the ephemeral token to the reviewed candidate. Existing
            # stable pages remain byte-identical when feature is not present.
            try:
                file=Path(self.translate_path("/index.html"))
                data=file.read_bytes()
                if b"<!-- beatbox-external-apps-candidate -->" not in data:
                    if state!="idle":self.send_error(409,"External session requires recovery");return
                    return super().do_GET()
                if data.count(b'<meta name="beatbox-external-token"') or data.count(b"<head>")!=1:
                    raise ValueError("Unexpected candidate page")
                data=data.replace(b"<head>",b'<head><meta name="beatbox-external-token" content="'+token.encode("ascii")+b'">',1)
                self.send_response(200)
                self.send_header("Content-Type","text/html; charset=utf-8")
                self.send_header("Content-Length",str(len(data)))
                self.end_headers()
                self.wfile.write(data)
            except (OSError,ValueError):
                self.send_error(503,"External app candidate unavailable")
    return KioskHandler

def load_broker():
    path=Path("/usr/local/libexec/jonos-beatbox/external-app-broker.py")
    if not trusted(path):raise PermissionError("Untrusted broker source")
    spec=importlib.util.spec_from_file_location("external_app_broker",path)
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

def wrap_installed_handler(base):
    """No privileged changes; reuse existing updater and static route behavior."""
    marker=Path.home()/".local/share/jonos-beatbox/external-state/session"
    return make_kiosk_handler(base,load_broker(),marker)

def prepare_launcher(source):
    """Generate a separate reviewed candidate; deny old GET controls at dispatch."""
    anchor="    handler = functools.partial(Handler, directory=str(ROOT))"
    if source.count(anchor)!=1 or "wrap_installed_handler" in source:
        raise ValueError("Unexpected/already integrated launcher; inspect manually")
    new="""    import importlib.util
    _external_path = pathlib.Path("/usr/local/libexec/jonos-beatbox/external-app-session.py")
    _external_spec = importlib.util.spec_from_file_location("external_session", _external_path)
    _external = importlib.util.module_from_spec(_external_spec)
    _external_spec.loader.exec_module(_external)
    _secure_handler = _external.wrap_installed_handler(Handler)
    handler = functools.partial(_secure_handler, directory=str(ROOT))"""
    candidate=source.replace(anchor,new).replace("connect-src 'none'","connect-src 'self'")
    shutdown="        server.shutdown()\n        server.server_close()"
    if candidate.count(shutdown)!=1:raise ValueError("Unexpected launcher shutdown; inspect manually")
    candidate=candidate.replace(shutdown,shutdown+"\n        _secure_handler.external_broker.shutdown()")
    compile(candidate,"secure-launcher-candidate.py","exec")
    return candidate

def self_test():
    import tempfile
    import http.client
    import unittest
    from unittest.mock import patch
    class SessionTests(unittest.TestCase):
        def test_prepare_launcher(self):
            src="import functools, pathlib\ndef main():\n    handler = functools.partial(Handler, directory=str(ROOT))\n    try:pass\n    finally:\n        server.shutdown()\n        server.server_close()\n"
            out=prepare_launcher(src)
            self.assertIn("wrap_installed_handler(Handler)",out)
            self.assertRaises(ValueError,prepare_launcher,out)
            self.assertRaises(ValueError,prepare_launcher,"unknown")
        def test_secure_kiosk_routes(self):
            import functools
            from types import SimpleNamespace
            path=Path(__file__).with_name("external-app-broker.py")
            spec=importlib.util.spec_from_file_location("broker_test",path)
            mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
            class Proc:
                def __init__(self,id):self.running=True
                def alive(self):return self.running
                def close(self):self.running=False
            class Base(http.server.SimpleHTTPRequestHandler):
                def log_message(self,*args):pass
                def do_GET(self):
                    if self.path.startswith("/external-apps/"):
                        self.send_response(200);self.end_headers();self.wfile.write(b"LEGACY")
                    else:super().do_GET()
                def end_headers(self):
                    self.send_header("Content-Security-Policy","default-src 'none'; connect-src 'self'")
                    super().end_headers()
            with tempfile.TemporaryDirectory() as tmp:
                root=Path(tmp)
                body=b'<!doctype html><html><head></head><body><!-- beatbox-external-apps-candidate --></body></html>'
                (root/"index.html").write_bytes(body);(root/"beat-lab.html").write_bytes(b"Playground")
                with patch.object(os,"geteuid",return_value=1000):
                    handler=make_kiosk_handler(Base,mod,root/"private"/"session",root/"legacy")
                broker=handler.external_broker
                self.assertFalse(broker.blocked)
                broker.inventory=lambda:{"beatsense":"fixture"}
                broker.spawn=Proc
                with http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(handler,directory=str(root))) as server:
                    worker=threading.Thread(target=server.serve_forever,daemon=True);worker.start()
                    def call(method,path,payload=None,token=None,origin=mod.ORIGIN,site=None):
                        conn=http.client.HTTPConnection("127.0.0.1",server.server_port,timeout=4)
                        headers={"Host":mod.HOST}
                        if site:headers["Sec-Fetch-Site"]=site
                        if payload is not None:
                            headers.update({"Origin":origin,"Content-Type":"application/json"})
                            if token:headers["X-BeatBox-External"]=token
                        try:
                            conn.request(method,path,json.dumps(payload) if payload is not None else None,headers)
                            res=conn.getresponse();return res.status,res.read(),res.getheader("Content-Security-Policy")
                        finally:conn.close()
                    try:
                        code,data,csp=call("GET","/")
                        self.assertEqual(code,200)
                        self.assertIn(handler.external_token.encode(),data)
                        self.assertEqual((root/"index.html").read_bytes(),body)
                        self.assertIn("connect-src 'self'",csp)
                        self.assertEqual(call("GET","/",site="cross-site")[0],403)
                        for method in ("GET","HEAD"):
                            self.assertEqual(call(method,"/external-apps/open/beatsense")[0],405)
                            self.assertEqual(call(method,"/external-apps/close")[0],405)
                            self.assertEqual(call(method,"/external-app/open")[0],405)
                        self.assertEqual(call("POST","/external-apps/close",{})[0],405)
                        request={"id":"beatsense","operation":"launch-001"}
                        self.assertEqual(call("POST","/external-app/open",request)[0],403)
                        self.assertEqual(call("POST","/external-app/open",request,handler.external_token,origin="http://127.0.0.1:8772")[0],403)
                        self.assertFalse(broker.marker.exists())
                        code,data,_=call("POST","/external-app/open",request,handler.external_token)
                        self.assertEqual(code,200);self.assertEqual(json.loads(data)["state"],"running")
                        self.assertEqual(call("GET","/beat-lab.html")[0],409)
                        code,data,_=call("POST","/external-app/close",{"id":"beatsense","operation":"close-001"},handler.external_token)
                        self.assertEqual(json.loads(data)["state"],"idle")
                        self.assertFalse(broker.marker.exists())
                        self.assertEqual(call("GET","/beat-lab.html")[0],200)
                    finally:server.shutdown();worker.join()
        def test_isolated_profiles(self):
            with tempfile.TemporaryDirectory() as tmp:
                one=profile_for("sticklab",tmp);two=profile_for("beatsense",tmp)
                self.assertNotEqual(one,two)
                self.assertEqual(one.stat().st_mode&0o777,0o700)
                self.assertIn('network.proxy.http_port',(one/"user.js").read_text())
                self.assertFalse((Path(tmp)/".local/share/jonos-beatbox/firefox").exists())
                self.assertRaises(ValueError,profile_for,"../../sh",tmp)
        def test_local_return_and_path_boundary(self):
            with tempfile.TemporaryDirectory() as tmp:
                entry=Path(tmp)/"index.html";entry.write_text("<html><head></head><body>Test</body></html>")
                event=threading.Event()
                # Bind first to obtain a disposable port and set its real origin.
                server=http.server.ThreadingHTTPServer(("127.0.0.1",0),http.server.BaseHTTPRequestHandler)
                origin="http://127.0.0.1:"+str(server.server_port);host=urlsplit(origin).netloc
                server.RequestHandlerClass=make_handler({"index.html":entry},"/",origin,"test-token",event)
                worker=threading.Thread(target=server.serve_forever,daemon=True);worker.start()
                def call(method,path,headers=None):
                    conn=http.client.HTTPConnection("127.0.0.1",server.server_port,timeout=3)
                    try:
                        conn.request(method,path,headers=headers or {"Host":host})
                        r=conn.getresponse();return r.status,r.read(),r.getheader("Content-Security-Policy")
                    finally:conn.close()
                try:
                    code,data,csp=call("GET","/")
                    self.assertEqual(code,200);self.assertIn(b"Return to BeatBox",data);self.assertIn("connect-src 'self'",csp)
                    self.assertNotIn(b"Return to BeatBox",entry.read_bytes())
                    self.assertEqual(call("GET","/%2e%2e/etc/passwd")[0],404)
                    self.assertEqual(call("GET","/",{"Host":"example.org"})[0],403)
                    self.assertEqual(call("POST","/__return",{"Host":host,"Origin":"https://example.org","X-BeatBox-Return":"test-token"})[0],403)
                    self.assertFalse(event.is_set())
                    self.assertEqual(call("POST","/__return",{"Host":host,"Origin":origin,"X-BeatBox-Return":"test-token"})[0],200)
                    self.assertTrue(event.wait(1))
                finally:server.shutdown();server.server_close();worker.join()
    suite=unittest.defaultTestLoader.loadTestsFromTestCase(SessionTests)
    result=unittest.TextTestRunner(verbosity=2).run(suite)
    return 0 if result.wasSuccessful() else 1

if __name__=="__main__":
    import sys
    if sys.argv[1:]==["--self-test"]:raise SystemExit(self_test())
    if len(sys.argv)==4 and sys.argv[1]=="--prepare-launcher":
        src,dst=map(Path,sys.argv[2:]);candidate=prepare_launcher(src.read_text())
        with dst.open("x") as f:f.write(candidate)
        print("Prepared distinct candidate; review before installing:",dst)
        raise SystemExit(0)
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("app",choices=APPS)
    args=parser.parse_args()
    raise SystemExit(run(args.app))
