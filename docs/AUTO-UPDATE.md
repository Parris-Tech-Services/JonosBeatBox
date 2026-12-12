# Automatic update staging

`python3 tools/auto-update.py STAGING_DIRECTORY` resolves the public repository's main branch to a commit, checks the Git blob hash against metadata at that commit and atomically stages its `index.html` without changing the installed app. It works without third-party Python packages. Failed downloads leave staged files untouched.

This is a partial implementation. It does not yet schedule checks, integrate the Studio build, install updates, restart Firefox or automatically restore a previous working version. Do not enable it as an unattended installer. GitHub metadata and download are both trusted via HTTPS, so the hash protects against mismatched downloads rather than a compromised repository or account. Test a candidate in the actual kiosk and implement atomic deployment, health verification and rollback before scheduling it on the Lenovo.
