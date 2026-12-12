# Mandatory repository and deployment policy — owner directive, 12 December 2026

Applies to **every AI agent** (ChatGPT, Codex, DeepSeek, Claude and future agents), as well as any automated contributor. This is the canonical project instruction; read it before starting every task.

1. Every project improvement must be committed and pushed to this canonical repository, with reproducible tests, evidence and a clear handoff. Never leave completed work exclusively in a chat, local worktree, USB stick, or the Lenovo. No private information, credentials, logs or personal configuration in this public repository.
2. Follow the existing task and resource lease protocol. Work in separate branches/worktrees when needed. Push tested changes, use PRs when another agent owns integration, and coordinate merge into main; never overwrite active work, bypass review or force-push.
3. The update channel is separate from development. Every tested, integrated application improvement should be included in the next stable release, with an immutable source commit, exact file hashes and release notes, after the designated release owner verifies the release gate. Experimental, failing or partial code may be pushed to a development branch but must not be published to stable. No direct untested deployment to the Lenovo.
4. The physical deployment owner (currently DeepSeek) must reconcile the existing automatic-update implementation, install and verify it once on the Lenovo, and maintain the stable channel. The app updater must only replace explicitly allowlisted application assets, never run downloaded privileged scripts, change boot configuration, alter accounts or expose remote access. OS and launcher updates require separately reviewed maintenance. Preserve user data, existing modes and rollback.
5. Every release must be tested, published through the documented update section, and checked for actual device adoption. Record commit, version, tests, device version when independently available and outstanding acceptance. If the device is offline, leave it on the last known good version and report deployment pending. Do not confuse pushed, published, downloaded, installed and physically verified.
6. No agent may report completion if the intended working changes have not been pushed, or claim a physical result that was not verified. If blocked, push safe partial work and evidence to an appropriate branch and record what remains. This rule is mandatory, not a suggestion.

# Agent coordination — mandatory before work

All agents must read this file and the live `coordination/claims.json` on main before selecting tasks. The canonical task IDs are in `docs/MASTER-BACKLOG.md`. Do not work from a stale local copy. This is a cooperative lock protocol, not a GitHub-enforced access policy.

## Claim before editing

1. Read current registry and backlog; skip completed tasks and physical reservations.
2. Pick a small batch, declare all shared resources/files you will touch. Claim using the CLI below or the GitHub contents API. A successful atomic write and readback of your lease are required **before** starting.
3. Use the same resource labels for overlapping files: `app:index` for index.html; `installer:setup` for setup-linux.sh; `installer:bootstrap` for install.sh; `installer:verify` for verify-linux.sh; `hardware:diagnostics` for identify/diagnose scripts; `docs:backlog` for MASTER-BACKLOG.md; `docs:readme` for README.md; `tests:shared` for shared tests; `physical:c260`, `disk:mint-media`, `disk:c260-target` for actual machine/disk operations. Other files use `file:<repo-relative-path>`. Declare multiple resources as needed; never use aliases for named resources.
4. Renew active leases before expiry (default 45 minutes). Re-read registry and check lease ownership and expiry immediately before every commit/push. If expired, missing or changed, stop, do not push.
5. Finish only after verified tests and provide commit/test evidence. Release if partial or blocked, with evidence recorded in the backlog or handover note. Keep claims narrow and release promptly. If a task is only partially done, do not mark complete.
6. Expired leases are not automatically stolen. Confirm the other agent stopped and use explicit reap with evidence; physical leases/reservations require explicit owner/user handover. Never treat a lease as permission to erase a disk.

## CLI (authenticated GitHub CLI)

```bash
python3 tools/claim.py status
python3 tools/claim.py claim 53 54 --owner deepseek --resource app:index --minutes 45
python3 tools/claim.py renew LEASE_ID --owner deepseek
python3 tools/claim.py finish LEASE_ID --owner deepseek --evidence "commit SHA; test output"
python3 tools/claim.py release LEASE_ID --owner deepseek
```

Use `--owner chatgpt` for ChatGPT. Only claim IDs you actually intend to finish; split leases if tasks may complete independently. The initial physical reservation for DeepSeek is a coordination hold based on the user's report, not confirmation that DeepSeek acknowledged it. Do not remove it until explicit handover from the user or DeepSeek.

## Connector-only agents

Use GitHub fetch_file to read claims.json and obtain its blob SHA; perform the same conflict checks and update the JSON via update_file with that SHA on main. Increment revision for each mutation, set UTC updated_at, use a unique lease UUID, verify exact owner/task/resource/expiry after writing. A 409/422 or stale SHA means stop and refetch; never force overwrite. The registry is the single source of truth for claims. Completion evidence must also be reflected in the backlog when its separate resource is available; no simultaneous edits to the backlog. Never overwrite other contributors' changes.

## Physical safety and security

Do not commit passwords, tokens, private serial numbers, personal files or addresses. No destructive operation is authorised by a claim. Use the disk-identification procedure and separately confirmed device and user permission. No agent may impersonate another owner's lease or release it without explicit handover. This system only works if every contributor follows the protocol; direct pushes outside it are not prevented.
