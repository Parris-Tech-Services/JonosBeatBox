#!/usr/bin/env python3
"""Read-only kiosk checks. Run as the intended desktop user, never as root."""
import argparse
import json
import os
import re
import sqlite3
import subprocess
from pathlib import Path


def command(*args):
    try:
        r=subprocess.run(args,capture_output=True,text=True,timeout=5,check=False)
        return r.stdout.strip() if r.returncode==0 else None
    except (OSError,subprocess.TimeoutExpired):return None


def profile_checks(profile):
    prefs={}
    for name in ('prefs.js','user.js'):
        f=profile/name
        if f.is_file():
            for m in re.finditer(r'user_pref\("([^"\n]+)",\s*(.*?)\);',f.read_text(errors='replace')):
                prefs[m[1]]=m[2]
    unsafe=[k for k in ('media.navigator.permission.disabled','media.navigator.streams.fake') if prefs.get(k)=='true']
    startup={k:prefs.get(k) for k in ('browser.startup.page','browser.sessionstore.resume_from_crash','browser.aboutwelcome.enabled','browser.shell.checkDefaultBrowser')}
    grant='UNKNOWN'
    db=profile/'permissions.sqlite'
    if db.is_file():
        try:
            with sqlite3.connect(db.resolve().as_uri()+'?mode=ro',uri=True,timeout=1) as c:
                rows=c.execute("SELECT origin,permission FROM moz_perms WHERE type='microphone'").fetchall()
            allowed=[origin for origin,permission in rows if permission==1]
            if any(origin!='http://127.0.0.1:8765' for origin in allowed):grant='REVIEW_OTHER_ORIGIN'
            elif allowed:grant='LOOPBACK_ONLY'
            else:grant='NO_PERSISTENT_GRANT'
        except sqlite3.Error:pass
    return {'profile_exists':profile.is_dir(),'unsafe_global_prefs':unsafe,'startup_preferences':startup,'microphone_permission':grant,
            'startup_status':'CONFIGURED' if startup=={'browser.startup.page':'0','browser.sessionstore.resume_from_crash':'false','browser.aboutwelcome.enabled':'false','browser.shell.checkDefaultBrowser':'false'} else 'REVIEW'}


def audio_checks(data):
    if not isinstance(data,list):return {'status':'UNKNOWN','capture_nodes':0,'explicit_no_suspend':0}
    sources=[x.get('info',{}).get('props',{}) for x in data if isinstance(x,dict) and x.get('type')=='PipeWire:Interface:Node' and x.get('info',{}).get('props',{}).get('media.class')=='Audio/Source']
    explicit=sum(str(x.get('session.suspend-timeout-seconds'))=='0' for x in sources)
    return {'status':'CONFIGURED_ALL_SOURCES' if sources and explicit==len(sources) else 'REVIEW' if sources else 'UNKNOWN','capture_nodes':len(sources),'explicit_no_suspend':explicit,
            'note':'Node configuration only; does not prove a first hit after silence is captured.'}


def oom_checks(active):
    enabled=[s for s in ('earlyoom.service','systemd-oomd.service') if active(s)=='active']
    return {'active_services':enabled,'status':'POLICY_PRESENT_REVIEW' if enabled else 'REVIEW','note':'Running service alone does not prove the browser is protected or restarted correctly.'}


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--profile',type=Path,default=Path.home()/'.local/share/jonos-beatbox/firefox');a=p.parse_args()
    if os.geteuid()==0:p.error('Run as the intended unprivileged BeatBox desktop user')
    raw=command('pw-dump');data=None
    if raw:
        try:data=json.loads(raw)
        except ValueError:pass
    result={'147_audio':audio_checks(data),'150_firefox':profile_checks(a.profile),'151_memory':oom_checks(lambda s:command('systemctl','is-active',s)),
            'physical_acceptance':'NOT_TESTED','note':'Read-only inventory; no package installs, service changes, profile edits, microphone recording or private origin disclosure.'}
    print(json.dumps(result,indent=2))

if __name__=='__main__':main()
