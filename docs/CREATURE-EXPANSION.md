# Creature Quest expanded roster

40 original Tuxemon sprite sheets: 15 evolution families (39 forms) and standalone Hydrone. 34 additional sheets, all 128×88 and exact upstream Git blob matches at 30b0514c9d451343e23980ba5baef4fd4d7545e9. Individual upstream attribution notices retained; world labels and XP are BeatBox design choices, not Tuxemon canon. Family edges checked against pinned upstream monster YAML history. Source credits still require manual visual and licence review before stable.

- Rhythm Forest — Rockitten → Rockat → Jemuar
- Rhythm Forest — Lambert → Legko → Moloch
- Neon City — Nut → Bolt → Arthrobolt
- Volcano Stage — Agnite → Agnidon → Agnigon
- Space Dome — Tweesher → Heronquak → Eaglace
- Rhythm Forest — Chloragon → Sapragon → Dragarbor
- Volcano Stage — Cardiling → Cardiwing → Cardinale
- Galaxy Arena — Merlicun → Firomenis
- Neon City — Wrougon → Allagon → Ferricran
- Space Dome — Noctula → Noctalo
- Galaxy Arena — Eyenemy → Eyesore
- Galaxy Arena — Cairfrey → Possessun
- Space Dome — Chillimp → Snowrilla
- Volcano Stage — Selket → Selmatek
- Rhythm Forest — Anoleaf → Gectile → Velocitile
- Neon City — Hydrone

Expansion is prepared separately because the active Flow integration session owns the application pages. The transformer adds full roster, real evolution chains, habitat filters, encyclopedia, validated world-mission alternative unlocks for new starters, and a musical encounter shortcut to the existing Echo Me mode. No new XP writing, microphone capture or fourth release file. Original native timing, saves and legacy discovery floor preserved. 236 deterministic roster checks executed in connector runtime. The CI dry-run checks exact PNG hashes, generated script syntax, size, cards and idempotency against current main. This is not native browser/Lenovo acceptance.

After app owner handover: `node tools/test-creature-expansion.cjs`, `node tools/integrate-creature-expansion.cjs --apply`, rerun test and full browser acceptance including all 40 sprites and filters, mission alternatives, encounter return, save/reset, both themes and compact layout. Reconcile any changed Flow hooks. Only release owner deploys after approval. The remainder of Set 1 is unaudited; membership overlap with the original 154-form pack has not been established. Upstream current sheets may differ from original release, so no blanket import. No claim of exact 45 forms; genuine two-stage families retained.

## Acceptance and handover

Commit `f9b7bb5` exact 40 sprite hashes verified on main; [deterministic CI 49075563603](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49075563603) passed. Native transformed-page browser tests committed in `23216b4`; [run 49075738772](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49075738772) observed completed / success. Stable sequence 31 at 3e09e71bbe23d495fca359ac12da0f0f3c76fdd7 was published separately; expanded 40-form pages are not yet integrated or deployed. Latest full-app test failure on prior candidate is the existing visible offline-copy assertion after the welcome panel was hidden; the active app owner must reconcile that. Coordinate with app/Flow lease owner, apply transformer only with app claim, run both browser suites, review credits and physical acceptance, then release via DeepSeek. No claim of physical installation.

## Dedicated Creature Quest arena

Owner requested its own stage rather than inherited Rhythm Forest. Original generated fantasy academy arena, no Pokémon logos or characters, 960×540 WebP, 132614 bytes, Git blob a2c4d2dfcf1886044d9821254fc7f0be602cbc08. The new integration transformer embeds the asset as a data URI, draws it in the existing stage-background callback only while Creature Quest is active and retains existing Flow background callback for other views or decode failure. Existing kit, hit layers, companion rendering and stage settings are unchanged. Browser acceptance checks actual canvas draws and no bleed into other stages. The generated stage preview with illustrated kit is a composition, not evidence of installed app. No fourth updater file needed. Prior expanded roster CI passed 236 deterministic and 86 browser checks. Re-run after Flow integration.

Dedicated arena acceptance: [CI 49076375712](https://github.com/Parris-Tech-Services/JonosBeatBox/actions/runs/49076375712), commit `4e824d1`, success. All 40 exact sprite hashes, 236 roster checks, page syntax/size/idempotency, arena asset hash and actual Chromium/Firefox canvas draws passed; arena excluded from other activities and restored on return. Apply the same expanded transformer after current Flow owner hands over the application page. The public repository contains only the original music/paw-emblem arena, not the first Pokémon-symbol concept. The 40-form/arena candidate is not yet installed. Existing release and other session's claim unchanged.
