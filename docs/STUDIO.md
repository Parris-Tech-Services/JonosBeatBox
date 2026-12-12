# BeatBox Studio integration

Build the current Free Play and Drum Tutor sources together with Python 3. The generator writes a single offline HTML document to stdout. Use a separate output directory to avoid truncating either source.

```sh
mkdir -p dist
python3 tools/build-studio.py > dist/index.html
node tests/studio.cjs
```

The smoke test needs Google Chrome and playwright-core available to Node. Pass a file URL as the last argument to exercise the generated local preview instead of the temporary loopback server.

On 12 December both local file and loopback tests passed at 1600×900 in headless Chrome. Tested shared light/dark preference across reload, Free Play demo, entering Tutor, play control, Beat Creator navigation, return and resumed rendering, and opening Tutor before delayed microphone startup. Free Play retains its dark performance canvas for contrast. The studio reuses the existing patterns and beat editor. Switching modes stops Free Play input. Return to Free Play and press Start microphone to resume. Tutor scoring uses taps and Space. It does not yet score microphone strikes.

Deployment owner should rebuild against the intended release, review any changes to input teardown, back up the installed page, and use the generated page in place of the release index. No extra route or network request is needed. Validate the actual Firefox kiosk, storage, permission behaviour and fullscreen transitions before handover. Do not treat this as physical acceptance.

Tasks 36, 41, 42 and 90 remain partial. The app integration has been tested locally. Desktop theme persistence, final panel layout and physical exercise testing still need verification.
