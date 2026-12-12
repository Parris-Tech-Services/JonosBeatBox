# Automatic update staging

`python3 tools/auto-update.py STAGING_DIRECTORY` shallow-fetches the public repository's main branch with Git, reads `index.html` from the fetched commit and atomically stages it without changing the installed app. It requires Git and Python 3. Failed downloads leave staged files untouched.

This is a partial implementation. It does not yet schedule checks, integrate the Studio build, install updates, restart Firefox or automatically restore a previous working version. Do not enable it as an unattended installer. Git transport is trusted via HTTPS, so commit integrity does not protect against a compromised repository or account. Test a candidate in the actual kiosk and implement atomic deployment, health verification and rollback before scheduling it on the Lenovo.
