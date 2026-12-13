# Loopback server and launcher acceptance — 13 December 2026

Task 116: automated native Python tests. Run `python3 tools/test-local-server.py` from a reviewed checkout. No dependencies beyond Python standard library. The test extracts the embedded Python launcher from setup-linux.sh, rather than implementing an imitation server. Tests use disposable loopback ports, temporary fixture files and temporary profile directories; no installer or real browser is launched.

## Evidence

Commit d5aa72d, exact native-tested test blob 08fe37ec300c4031f61fe0082e65445b2150f60e, verified by GitHub readback. **13/13 tests passed** in 3.214 seconds on Linux. The test was run against a local reconstruction of the complete embedded launcher fetched from setup-linux.sh blob f6f9ff2b3cbbca7a54ff22cc0907d202adc88155. Embedded fixture SHA-256 a0349220ed336f51e6a77b936e1e3f33d57e954da973cf35d1f5495ae2699b8f. A full GitHub clone was unavailable due to DNS in the execution container.

| Test area | Result |
|---|---|
| Three allowed pages and query-string startup | PASS; exact fixture bytes and expected headers |
| Nine blocked paths, GET and HEAD | PASS; 18 requests, including encoded traversal and private file |
| HEAD on all three pages | PASS; empty body, correct length |
| Unsupported POST/PUT/DELETE/OPTIONS/TRACE | PASS; no fixture mutation |
| Loopback bind and occupied port | PASS |
| Server shutdown | PASS; worker stopped and socket no longer accepts connections |
| Launcher clean exit and windowed mode | PASS |
| Three-attempt restart ceiling and successful retry | PASS |
| Signal exit and browser launch exception | PASS; server socket closes |

The launcher lifecycle tests use real HTTP servers but replace the Firefox subprocess call and sleep with controlled test doubles; they do not establish that Firefox itself starts or recovers. The legacy handler tested here deliberately rejects the new update endpoints; the managed Settings routes must pass their separate integration tests before deployment.

## Remaining gates

Task 116 is complete as an automated-test deliverable. Tasks 21–24, 114, 122 and physical acceptance remain separately gated. Re-run against the final integrated source and installed launcher; verify actual Firefox startup, real browser network trace, restricted update routes, crash recovery and a separate LAN-device connection refusal. Never expose the service to the LAN to make a test pass. No stable manifest, installer, app page or installed device changes were made in this batch.
