#!/usr/bin/env python3
import importlib.util
from pathlib import Path
import sqlite3
import tempfile
import unittest

spec=importlib.util.spec_from_file_location('kiosk',Path(__file__).with_name('check-kiosk-readiness.py'))
k=importlib.util.module_from_spec(spec);spec.loader.exec_module(k)

class Checks(unittest.TestCase):
    def test_missing_profile(self):
        with tempfile.TemporaryDirectory() as d:self.assertFalse(k.profile_checks(Path(d)/'missing')['profile_exists'])
    def test_profile(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d);(p/'prefs.js').write_text('user_pref("browser.startup.page", 1);\n');(p/'user.js').write_text('user_pref("browser.startup.page", 0);\nuser_pref("browser.sessionstore.resume_from_crash", false);\nuser_pref("browser.aboutwelcome.enabled", false);\nuser_pref("browser.shell.checkDefaultBrowser", false);\n')
            self.assertEqual(k.profile_checks(p)['startup_status'],'CONFIGURED')
    def test_unsafe_prefs(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d);(p/'user.js').write_text('user_pref("media.navigator.permission.disabled", true);\n');self.assertEqual(k.profile_checks(p)['unsafe_global_prefs'],['media.navigator.permission.disabled'])
    def test_permissions(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)
            with sqlite3.connect(p/'permissions.sqlite') as c:
                c.execute('CREATE TABLE moz_perms(origin,type,permission)');c.execute('INSERT INTO moz_perms VALUES (?,?,?)',('http://127.0.0.1:8765','microphone',1))
            self.assertEqual(k.profile_checks(p)['microphone_permission'],'LOOPBACK_ONLY')
            with sqlite3.connect(p/'permissions.sqlite') as c:c.execute('INSERT INTO moz_perms VALUES (?,?,?)',('https://example.invalid','microphone',1))
            r=k.profile_checks(p);self.assertEqual(r['microphone_permission'],'REVIEW_OTHER_ORIGIN');self.assertNotIn('example.invalid',str(r))
    def test_audio(self):
        def node(value):return {'type':'PipeWire:Interface:Node','info':{'props':{'media.class':'Audio/Source','session.suspend-timeout-seconds':value}}}
        self.assertEqual(k.audio_checks(None)['status'],'UNKNOWN');self.assertEqual(k.audio_checks([node(0)])['status'],'CONFIGURED_ALL_SOURCES');self.assertEqual(k.audio_checks([node(0),node(5)])['status'],'REVIEW')
    def test_oom(self):
        self.assertEqual(k.oom_checks(lambda s:'active' if s=='earlyoom.service' else None)['status'],'POLICY_PRESENT_REVIEW');self.assertEqual(k.oom_checks(lambda s:None)['status'],'REVIEW')

if __name__=='__main__':unittest.main(verbosity=2)
