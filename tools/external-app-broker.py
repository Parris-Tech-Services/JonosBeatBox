#!/usr/bin/env python3
"""Unprivileged broker candidate. No network listener, installer or shell execution on import."""
import hmac
import json
import os
import re
import stat
import subprocess
import threading
from pathlib import Path

ORIGIN = "http://127.0.0.1:8765"
HOST = "127.0.0.1:8765"
IDS = ("sticklab","drumcraft","beatsense")
ROOT = Path("/usr/local/libexec/jonos-beatbox/external-apps")
OP = re.compile(r"[a-zA-Z0-9-]{8,80}\Z")
MAX_BODY = 512
ROUTES = {"/external-app/status":"status","/external-app/open":"open","/external-app/close":"close"}

def trusted_file(path, executable=False):
    """Only root-owned, non-writable, non-symlink paths including ancestors."""
    for p in (path, *path.parents):
        s=p.lstat()
        if s.st_uid!=0 or s.st_mode & 0o022 or stat.S_ISLNK(s.st_mode):
            return False
        if p!=path and not stat.S_ISDIR(s.st_mode):
            return False
    return stat.S_ISREG(path.lstat().st_mode) and (not executable or bool(path.stat().st_mode & 0o111))

def installed():
    result={}
    for id in IDS:
        try:
            wrapper=ROOT/id
            review=ROOT/(id+".json")
            if not trusted_file(wrapper,True) or not trusted_file(review):
                continue
            with review.open("rb") as f:
                raw=f.read(4097)
            if len(raw)>4096:
                continue
            d=json.loads(raw)
            if set(d)=={"id","state","version"} and d["id"]==id and d["state"]=="ready" and isinstance(d["version"],str) and 0<len(d["version"])<=80:
                result[id]=d["version"]
        except (OSError,ValueError,TypeError):
            pass
    return result

def staged_inventory():
    """Report observed installed pages, never promote them to approved readiness."""
    result={}
    for id in IDS:
        try:
            if trusted_file(Path("/opt/jonos-beatbox/external-apps")/id/"index.html"):
                result[id]="local install"
        except OSError:
            pass
    return result

class Process:
    def __init__(self,id):
        if os.geteuid()==0 or id not in IDS:
            raise PermissionError("Unprivileged fixed ID required")
        wrapper=ROOT/id
        if not trusted_file(wrapper,True):
            raise PermissionError("Untrusted launcher")
        self.proc=subprocess.Popen([str(wrapper)],shell=False,start_new_session=True,
            stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,
            close_fds=True)
    def alive(self):
        if self.proc.poll() is None:
            return True
        # A wrapper may exit before its children. Treat a remaining group as active.
        try:
            os.killpg(self.proc.pid,0)
            return True
        except ProcessLookupError:
            return False
        except PermissionError:
            return True
    def close(self):
        # Signal only the owned, unreaped leader; wrapper must supervise children.
        if self.proc.poll() is None:
            self.proc.terminate()
            try:
                self.proc.wait(timeout=3)
            except subprocess.TimeoutExpired:
                pass

class Broker:
    def __init__(self,marker,inventory=installed,spawn=Process):
        self.marker=Path(marker)
        self.inventory=inventory
        self.spawn=spawn
        self.lock=threading.Lock()
        self.proc=None
        self.app=None
        self.last=None
        self.seen=set()
        # A prior unclean exit is NOT proof that external audio has stopped.
        self.blocked=self.marker.exists() or self.marker.is_symlink()
    def _reserve(self):
        fd=os.open(self.marker,os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW,0o600)
        try:
            os.write(fd,b"External session pending; verify all owned processes exited before recovery.\n")
            os.fsync(fd)
        finally:
            os.close(fd)
        self._sync_parent()
    def _sync_parent(self):
        fd=os.open(self.marker.parent,os.O_RDONLY|os.O_DIRECTORY)
        try:
            os.fsync(fd)
        finally:
            os.close(fd)
    def _observe(self):
        if self.proc is None and (self.marker.exists() or self.marker.is_symlink()):
            self.blocked=True
        if self.proc is not None and not self.proc.alive():
            try:
                self.marker.unlink()
                self._sync_parent()
            except OSError:
                self.blocked=True
            self.proc=None
            self.app=None
    def _state(self,op=None):
        self._observe()
        available=self.inventory() if not self.blocked else {}
        payload={"state":"unknown" if self.blocked else "running" if self.proc else "idle",
                 "app":self.app,"apps":[{"id":id,"state":"ready","version":v}
                 for id,v in available.items() if id in IDS]}
        if not self.blocked and self.inventory is installed:
            payload["apps"].extend({"id":id,"state":"installed","version":v} for id,v in staged_inventory().items() if id not in available)
        if op is not None:
            if op!=self.last or self.blocked:
                payload["state"]="unknown"
            else:
                payload["operation"]=op
        return payload
    def shutdown(self):
        """Only request close of the owned process; retain marker if uncertain."""
        with self.lock:
            if self.proc is not None:
                try:self.proc.close()
                except Exception:self.blocked=True
            self._observe()
            return not self.blocked and self.proc is None
    def handle(self,action,body):
        if not isinstance(body,dict) or action not in ROUTES.values():
            raise ValueError("Invalid request")
        expected={"operation"} if action=="status" else {"id","operation"}
        if set(body)!=expected:
            raise ValueError("Unexpected fields")
        op=body["operation"]
        if not (action=="status" and op is None) and (not isinstance(op,str) or not OP.fullmatch(op)):
            raise ValueError("Invalid operation")
        if action!="status" and (not isinstance(body["id"],str) or body["id"] not in IDS):
            raise ValueError("Invalid app")
        with self.lock:
            self._observe()
            if action=="status":
                return self._state(op)
            if self.blocked or op in self.seen or len(self.seen)>=512:
                return self._state(op)
            self.seen.add(op)
            self.last=op
            id=body["id"]
            if action=="open":
                if self.proc is None and id in self.inventory():
                    try:
                        self._reserve()
                        self.proc=self.spawn(id)
                        self.app=id
                    except Exception:
                        # Uncertain spawn/reservation: never claim idle.
                        self.blocked=True
                return self._state(op)
            if self.proc is not None and self.app==id:
                try:
                    self.proc.close()
                except Exception:
                    self.blocked=True
            return self._state(op)

def authorised(peer,headers,token):
    if peer!="127.0.0.1" or not isinstance(token,str) or not token.isascii() or len(token)<32:
        return False
    def one(name):
        values=headers.get_all(name,[])
        return values[0] if len(values)==1 else None
    supplied=one("X-BeatBox-External")
    return (one("Host")==HOST and one("Origin")==ORIGIN and
            one("Content-Type")=="application/json" and
            not headers.get_all("Transfer-Encoding") and
            not headers.get_all("Expect") and
            isinstance(supplied,str) and supplied.isascii() and
            hmac.compare_digest(supplied,token))

def parse_body(raw):
    if len(raw)>MAX_BODY:
        raise ValueError("Body too large")
    def pairs(items):
        result={}
        for k,v in items:
            if k in result:
                raise ValueError("Duplicate field")
            result[k]=v
        return result
    return json.loads(raw,object_pairs_hook=pairs)

class ExternalRoutes:
    """Mount BEFORE existing routes, only after reviewing launcher lifecycle.
    Integration must create fresh secret token per trusted kiosk session and
    inject it into BeatBox only. Never serve token to third-party app origins.
    """
    external_broker=None
    external_token=None
    def external_reply(self,code,payload):
        data=json.dumps(payload,allow_nan=False).encode()
        self.send_response(code)
        self.send_header("Content-Type","application/json")
        self.send_header("Content-Length",str(len(data)))
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        self.end_headers()
        self.wfile.write(data)
    def do_POST(self):
        action=ROUTES.get(self.path)
        if action is None:
            return super().do_POST()
        self.close_connection=True
        if not authorised(self.client_address[0],self.headers,self.external_token):
            return self.external_reply(403,{"state":"unknown"})
        sizes=self.headers.get_all("Content-Length",[])
        if len(sizes)!=1 or not sizes[0].isascii() or not sizes[0].isdigit() or len(sizes[0])>4 or not 1<=int(sizes[0])<=MAX_BODY:
            return self.external_reply(400,{"state":"unknown"})
        if self.external_broker is None:
            return self.external_reply(503,{"state":"unknown"})
        try:
            self.connection.settimeout(5)
            raw=self.rfile.read(int(sizes[0]))
            if len(raw)!=int(sizes[0]):
                raise ValueError("Incomplete body")
            result=self.external_broker.handle(action,parse_body(raw))
        except (ValueError,TypeError,KeyError,OSError,RecursionError):
            return self.external_reply(400,{"state":"unknown"})
        return self.external_reply(200,result)
