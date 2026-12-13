# BeatBox checks

GitHub Actions runs on application, tool, test, workflow and stable manifest changes in pull requests and pushes to main. Documentation and coordination changes alone do not trigger a run. Use **Actions → BeatBox checks → Run workflow** to include the existing stable release. The workflow uses one Ubuntu 24.04 runner, read-only repository access, no deployment credentials and no artifact uploads.

## Reproduce locally

Use a full Git checkout, Bash, Node 20 or newer, npm and a host supporting Playwright Chromium and Firefox. Browser installation needs network access and installing Linux system packages may require administrator access. The application tests use isolated profiles and simulated microphones. No physical gear is needed.

```sh
deps=$(mktemp -d)
npm install --prefix "$deps" --ignore-scripts --no-audit --no-fund playwright@1.66.0
"$deps/node_modules/.bin/playwright" install --with-deps chromium firefox
export NODE_PATH="$deps/node_modules"
node tools/audit-runtime.cjs --self-test
node tools/audit-runtime.cjs
node tests/app-behaviour.test.mjs
node tools/test-playground.cjs
node tools/test-musical-polish.cjs
node tools/test-families.cjs
node tests/browser-privacy.cjs
node tests/browser-access.cjs
node tests/browser-input.cjs
node tests/browser-mic-state.cjs
```

A missing browser or failing assertion fails the job. Steps skipped after an error have no result. An unchanged manifest skips the stable check and the job summary says so. A successful checkout test alone gives no assurance about the installed version.

On a headless Ubuntu runner without working audio output, install PulseAudio and start a null sink before the browser tests. The workflow runs `pulseaudio --start --exit-idle-time=-1`, `pactl load-module module-null-sink sink_name=beatbox` and `pactl set-default-sink beatbox` on an ephemeral runner. A desktop with working audio needs no change.

## Before publishing

Run `node tests/stable-browser.cjs /path/to/preview.json` against the preview from tools/publish-update.py. Without a path this reads updates/stable.json. It checks the exact three filenames, sizes and SHA-256 digests against the named Git commit and runs privacy and microphone tests on those bytes in a temporary directory. The release owner still verifies hardware, packaging and adoption. A failed check after a direct push cannot undo publication.
