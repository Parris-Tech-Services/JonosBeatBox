#!/usr/bin/env python3
import importlib.util
import json
import tempfile
import unittest
from email.message import Message
from pathlib import Path
from unittest.mock import patch
import http.client
import http.server
import threading

def load(name):
    path=Path(__file__).with_name(name+".py")
    spec=importlib.util.spec_from_file_location(name,path)
    mod=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

b=load("external-app-broker")
i=load("external-app-install")

class Fake:
    def __init__(self,id):
        self.id=id
        self.running=True
        self.closes=0
    def alive(self): return self.running
    def close(self):
        self.closes+=1
        self.running=False

class BrokerTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.marker=Path(self.tmp.name)/"session"
        self.created=[]
        def spawn(id):
            p=Fake(id)
            self.created.append(p)
            return p
        self.b=b.Broker(self.marker,lambda:{"sticklab":"1","aubio":"2"},spawn)
    def req(self,action,id=None,op=None):
        return self.b.handle(action,{"operation":op} if action=="status" else {"id":id,"operation":op})
    def test_idle(self):
        r=self.req("status")
        self.assertEqual(r["state"],"idle")
        self.assertEqual([x["id"] for x in r["apps"]],["sticklab"])
    def test_open_close_and_replay(self):
        r=self.req("open","sticklab","open-0001")
        self.assertEqual(r["state"],"running")
        self.assertTrue(self.marker.exists())
        self.req("open","sticklab","open-0001")
        self.assertEqual(len(self.created),1)
        self.assertEqual(self.req("close","sticklab","close-001")["state"],"idle")
        self.assertFalse(self.marker.exists())
        self.assertEqual(self.req("open","sticklab","open-0001")["state"],"unknown")
        self.assertEqual(len(self.created),1)
    def test_unknown_and_unavailable(self):
        for id in ("aubio","../bin/sh","https://example.org",None,["sticklab"]):
            with self.assertRaises(ValueError): self.req("open",id,"open-0001")
        self.assertEqual(self.req("open","drumcraft","open-0002")["state"],"idle")
        self.assertEqual(len(self.created),0)
    def test_external_exit(self):
        self.req("open","sticklab","open-0001")
        self.created[0].running=False
        self.assertEqual(self.req("status",op="open-0001")["state"],"idle")
        self.assertFalse(self.marker.exists())
    def test_restart_fails_closed(self):
        self.req("open","sticklab","open-0001")
        other=b.Broker(self.marker,lambda:{"sticklab":"1"},Fake)
        self.assertEqual(other.handle("status",{"operation":None})["state"],"unknown")
        self.assertEqual(other.handle("open",{"id":"sticklab","operation":"open-0002"})["state"],"unknown")
    def test_marker_appears_after_initialisation(self):
        self.marker.write_text("uncertain")
        self.assertEqual(self.req("status")["state"],"unknown")
    def test_spawn_failure_keeps_marker(self):
        def fail(id): raise OSError("uncertain")
        self.b.spawn=fail
        self.assertEqual(self.req("open","sticklab","open-0001")["state"],"unknown")
        self.assertTrue(self.marker.exists())
    def test_no_duplicate_process(self):
        self.req("open","sticklab","open-0001")
        self.req("open","sticklab","open-0002")
        self.assertEqual(len(self.created),1)
    def test_unrecognised_operation(self):
        self.assertEqual(self.req("status",op="unknown-01")["state"],"unknown")
    def test_validation(self):
        for body in ({}, {"id":"sticklab","operation":"x"}, {"id":"sticklab","operation":"valid-0001","cmd":"sh"}):
            with self.assertRaises(ValueError): self.b.handle("open",body)
        with self.assertRaises(ValueError): b.parse_body(b'{"id":"sticklab","id":"cava"}')
        with self.assertRaises(ValueError): b.parse_body(b"x"*513)
    def test_authorisation(self):
        headers=Message()
        token="a"*40
        for k,v in {"Host":b.HOST,"Origin":b.ORIGIN,"Content-Type":"application/json","X-BeatBox-External":token}.items():headers[k]=v
        self.assertTrue(b.authorised("127.0.0.1",headers,token))
        self.assertFalse(b.authorised("192.0.2.1",headers,token))
        self.assertFalse(b.authorised("127.0.0.1",headers,"b"*40))
        headers["Origin"]="https://example.org"
        self.assertFalse(b.authorised("127.0.0.1",headers,token))
    def test_real_loopback_http(self):
        broker=self.b
        class Base(http.server.BaseHTTPRequestHandler):
            def log_message(self,*args): pass
        class Handler(b.ExternalRoutes,Base):
            external_broker=broker
            external_token="a"*40
        with http.server.ThreadingHTTPServer(("127.0.0.1",0),Handler) as server:
            worker=threading.Thread(target=server.serve_forever,daemon=True)
            worker.start()
            def call(path,body,token="a"*40,origin=b.ORIGIN):
                conn=http.client.HTTPConnection("127.0.0.1",server.server_port,timeout=4)
                try:
                    conn.request("POST",path,json.dumps(body),{"Host":b.HOST,"Origin":origin,"Content-Type":"application/json","X-BeatBox-External":token})
                    res=conn.getresponse()
                    return res.status,json.loads(res.read())
                finally:conn.close()
            try:
                self.assertEqual(call("/external-app/status",{"operation":None})[1]["state"],"idle")
                self.assertEqual(call("/external-app/open",{"id":"sticklab","operation":"open-0001"},token="bad")[0],403)
                self.assertEqual(call("/external-app/open",{"id":"sticklab","operation":"open-0001"},origin="https://example.org")[0],403)
                self.assertEqual(call("/external-app/open",{"id":"../../sh","operation":"open-0001"})[0],400)
                self.assertEqual(call("/external-app/open",{"id":"sticklab","operation":"open-0001"})[1]["state"],"running")
                self.assertEqual(call("/external-app/close",{"id":"sticklab","operation":"close-001"})[1]["state"],"idle")
            finally:server.shutdown();worker.join()

class StageTests(unittest.TestCase):
    def test_dry_run(self):
        self.assertEqual(i.plan("sticklab")["state"],"staged-not-verified")
        self.assertEqual(i.plan("beatsense")["files"],11)
        self.assertTrue(i.plan("drumcraft")["build_required"])
        self.assertFalse(i.plan("sticklab")["build_required"])
    def test_manifest_ids(self):
        for _,rev,_,files in i.APPS.values():
            self.assertRegex(rev,r"^[0-9a-f]{40}$")
            for sha in files.values():self.assertRegex(sha,r"^[0-9a-f]{40}$")
    def test_stage_and_refuse_overwrite(self):
        data=b"offline fixture"
        fixture=("example/test","a"*40,"docs/",{"index.html":i.blob_id(data),"../LICENSE":i.blob_id(data)})
        with tempfile.TemporaryDirectory() as tmp,patch.dict(i.APPS,{"fixture":fixture}):
            dest=Path(tmp)/"stage"
            urls=[]
            def fetch(url):urls.append(url);return data
            m=i.stage("fixture",dest,fetch)
            self.assertEqual((dest/"index.html").read_bytes(),data)
            self.assertTrue((dest/"LICENSE").exists())
            self.assertTrue(urls[1].endswith("/LICENSE"))
            self.assertEqual(m["state"],"staged-not-verified")
            with self.assertRaises(FileExistsError):i.stage("fixture",dest,fetch)
    def test_bad_hash_no_partial_destination(self):
        fixture=("example/test","a"*40,"",{"index.html":"0"*40})
        with tempfile.TemporaryDirectory() as tmp,patch.dict(i.APPS,{"fixture":fixture}):
            dest=Path(tmp)/"stage"
            with self.assertRaises(ValueError):i.stage("fixture",dest,lambda url:b"wrong")
            self.assertFalse(dest.exists())
            self.assertEqual(list(Path(tmp).iterdir()),[])
    def test_blob(self):
        self.assertEqual(i.blob_id(b""),"e69de29bb2d1d6434b8b29ae775ad8c2e48c5391")

if __name__=="__main__":unittest.main(verbosity=2)
