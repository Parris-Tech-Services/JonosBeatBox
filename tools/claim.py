#!/usr/bin/env python3
"""Shared task lease manager. Requires authenticated gh CLI with repo write access."""
import argparse
import base64
import copy
import datetime as dt
import json
import pathlib
import re
import subprocess
import sys
import uuid

REPO = "Parris-Tech-Services/JonosBeatBox"
PATH = "coordination/claims.json"
API = f"repos/{REPO}/contents/{PATH}"
UTC = dt.timezone.utc

BACKLOG = pathlib.Path(__file__).resolve().parent.parent / "docs" / "MASTER-BACKLOG.md"

def max_task_id():
    """Highest task number present in the backlog.

    The backlog has grown past its original 145 tasks, so a hard-coded ceiling
    silently made every appended task (146+) impossible to claim. Derive the
    range from the backlog itself and fall back to a generous bound.
    """
    try:
        ids = [int(m) for m in re.findall(r"^(\d+)\.\s", BACKLOG.read_text(), re.M)]
    except OSError:
        return 500
    return max(ids) if ids else 500

def now():
    return dt.datetime.now(UTC)
def stamp(t):
    return t.isoformat(timespec="seconds").replace("+00:00", "Z")
def expired(c, t):
    return c.get("expires_at") is not None and dt.datetime.fromisoformat(c["expires_at"].replace("Z", "+00:00")) <= t
def gh(*args, payload=None):
    p = subprocess.run(["gh", "api", *args], input=json.dumps(payload) if payload is not None else None,
                       text=True, capture_output=True)
    if p.returncode:
        raise RuntimeError(p.stderr.strip() or "GitHub API failed")
    return json.loads(p.stdout)
def read():
    obj = gh(API + "?ref=main")
    return json.loads(base64.b64decode(obj["content"])), obj["sha"]
def write(state, sha, message):
    data = (json.dumps(state, indent=2, sort_keys=True) + "\n").encode()
    return gh(API, "--method", "PUT", "--input", "-", payload={
        "message": message, "content": base64.b64encode(data).decode(), "sha": sha, "branch": "main"})
def conflicts(a, tasks, resources):
    return bool(set(a["tasks"]) & set(tasks) or set(a["resources"]) & set(resources)
                or ("repo:all" in resources and a["resources"])
                or ("repo:all" in a["resources"] and resources))
def change(state, a, t):
    s = copy.deepcopy(state)
    if s.get("schema") != 1:
        raise ValueError("Unknown registry schema")
    claims = s["claims"]
    if a.action == "claim":
        tasks = sorted(set(a.tasks))
        resources = sorted(set(a.resource))
        ceiling = max_task_id()
        if not tasks or not all(1 <= x <= ceiling for x in tasks):
            raise ValueError(f"Choose task IDs 1-{ceiling} (the highest number in the backlog)")
        if not resources:
            raise ValueError("Declare at least one resource")
        if any(str(x) in s["completed"] for x in tasks):
            raise ValueError("Task already completed; review evidence first")
        for x in s["reservations"]:
            if x["owner"] != a.owner and conflicts(x, tasks, resources):
                raise ValueError("Reserved for " + x["owner"] + "; explicit handover required")
        for x in claims:
            if conflicts(x, tasks, resources):
                raise ValueError("Conflict with " + x["owner"] + " lease " + x["lease_id"] +
                                 (" (expired; explicit release/reap required)" if expired(x,t) else ""))
        lease = {"lease_id":str(uuid.uuid4()),"owner":a.owner,"tasks":tasks,"resources":resources,
                 "claimed_at":stamp(t),"expires_at":stamp(t+dt.timedelta(minutes=a.minutes))}
        claims.append(lease)
    elif a.action == "handover":
        # Explicit user-authorised handover only; never expiry-based for physical work.
        old = [x for x in s["reservations"] if x["owner"] == a.owner]
        if not old or not a.evidence.strip():
            raise ValueError("Reservation not found or handover evidence missing")
        s["reservations"] = [x for x in s["reservations"] if x["owner"] != a.owner]
        s.setdefault("handovers", []).append({"owner":a.owner,"at":stamp(t),"evidence":a.evidence})
    else:
        lease = next((x for x in claims if x["lease_id"] == a.lease), None)
        if not lease:
            raise ValueError("Lease missing; refresh registry")
        if a.action == "reap":
            if not expired(lease,t) or not a.evidence.strip():
                raise ValueError("Reap requires expiry and evidence of safe handover/stop")
            if any(r.startswith(("physical:", "disk:")) for r in lease["resources"]):
                raise ValueError("Physical/disk leases require owner release, not reap")
            claims.remove(lease)
            s.setdefault("handovers",[]).append({"lease":a.lease,"at":stamp(t),"evidence":a.evidence})
        else:
            if lease["owner"] != a.owner:
                raise ValueError("Wrong lease owner")
            if a.action == "renew":
                if expired(lease,t):
                    raise ValueError("Expired; stop work and explicitly release/reclaim")
                lease["expires_at"] = stamp(t+dt.timedelta(minutes=a.minutes))
            elif a.action == "finish":
                if expired(lease,t) or not a.evidence.strip():
                    raise ValueError("Active lease and verification evidence required")
                for task in lease["tasks"]:
                    s["completed"][str(task)] = {"owner":a.owner,"evidence":a.evidence,"at":stamp(t)}
                claims.remove(lease)
            elif a.action == "release":
                claims.remove(lease)
    s["revision"] += 1
    s["updated_at"] = stamp(t)
    return s
def parser():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="action", required=True)
    sub.add_parser("status")
    def owner(q): q.add_argument("--owner",required=True,choices=["chatgpt","deepseek","human"])
    def minutes(q): q.add_argument("--minutes",type=int,default=45,choices=range(5,121),metavar="5–120")
    c=sub.add_parser("claim"); owner(c); c.add_argument("tasks",type=int,nargs="+"); c.add_argument("--resource",action="append",required=True); minutes(c)
    for name in ("renew","finish","release","reap"):
        q=sub.add_parser(name); q.add_argument("lease"); owner(q)
        if name=="renew": minutes(q)
        if name in ("finish","reap"): q.add_argument("--evidence",required=True)
    h=sub.add_parser("handover"); owner(h); h.add_argument("--evidence",required=True)
    return p
def main():
    a=parser().parse_args()
    try:
        state, sha=read()
        if a.action=="status":
            print(json.dumps(state,indent=2)); return 0
        updated=change(state,a,now())
        # Compare-and-swap: never blindly overwrite, retry or reuse stale state.
        write(updated,sha,f"coordination: {a.action} by {a.owner}")
        current,_=read()
        if current["revision"] < updated["revision"]:
            raise RuntimeError("Cannot verify registry update")
        if a.action=="claim":
            lease=updated["claims"][-1]
            if not any(x["lease_id"]==lease["lease_id"] for x in current["claims"]):
                raise RuntimeError("Lease not present after write; do not start work")
            print("CLAIMED",lease["lease_id"],"until",lease["expires_at"])
        else:
            present = next((x for x in current["claims"] if x["lease_id"] == getattr(a,"lease",None)), None)
            if a.action == "renew" and (not present or present["owner"] != a.owner or expired(present,now())):
                raise RuntimeError("Renewal not verified; stop work")
            if a.action in ("finish","release","reap") and present:
                raise RuntimeError("Lease removal not verified")
            if a.action == "finish" and any(current["completed"].get(k) != v for k,v in updated["completed"].items()):
                raise RuntimeError("Completion evidence not verified")
            if a.action == "handover" and any(x["owner"]==a.owner for x in current["reservations"]):
                raise RuntimeError("Reservation release not verified")
            print("Updated registry revision",updated["revision"])
        return 0
    except (RuntimeError,ValueError,KeyError) as e:
        print("STOP:",e,"— refresh status before retrying; do not start work.",file=sys.stderr)
        return 1
if __name__=="__main__":
    sys.exit(main())
