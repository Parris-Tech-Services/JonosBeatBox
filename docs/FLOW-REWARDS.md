# Flow cosmetic rewards — task 209 isolated slice

The model in modules/flow-rewards.js is ready to integrate, independently of DeepSeek's app-page work. Run node tests/flow-rewards.test.cjs. 212 cosmetic reward checks passed in the deterministic V8 runtime, prior to commit. No app page, CI workflow, stable manifest or audio pipeline changed by this slice.

21 original cosmetic definitions across five optional categories: drum skin, palette, effect, badge, and environmental atmosphere. Unlocks derive from accepted lifetime XP and best streak, never consume XP or restrict base worlds, instruments, lessons or accessibility. The initial thresholds are playtest defaults, not a final economy. Each item exposes three colour swatches for a local preview. No random, daily or paid mechanic.

## Integration contract for DeepSeek

1. Inline the exact BeatBoxRewardsFactory from modules/flow-rewards.js into the existing offline app bundle, like the shared Flow factory.
2. Preserve the `rewards` fragment within the existing beatbox-flow-v1 save. Call Rewards.clean(record.rewards, record) on load and Rewards.withRewards(record, state) when saving. The existing Flow clean/flush functions currently omit unknown fields; adapt them so progress awards and preference changes cannot discard the rewards fragment, and never overwrite newer selections from another page. Do not introduce an additional localStorage key.
3. Expose Rewards.list(state, progress) in an optional cosmetics panel: preview swatches, item name, slot, unlocked/equipped state, exact remaining XP and best-streak requirement. Use Rewards.equip for selection and Rewards.reset for per-slot/all cosmetic reset. Neither reset nor equip changes XP/best. Show Rewards.newlyUnlocked once on crossing; no live region chatter. All five normal worlds and core kit remain accessible.
4. Map equipped IDs to original stage/drum art treatments; colours are previews, not finished artwork. Respect reduced motion and all intensity/flash controls. Cosmetic effects must never increase maximum flash rate or block input.
5. Global privacy reset must remove the existing whole Flow key without recreation; ordinary streak reset must preserve cosmetics. Test reload, corrupt/denied storage, multiple pages, reset scope, older save compatibility, actual visual application and keyboard/touch access.
6. Add node tests/flow-rewards.test.cjs to CI when claiming the workflow resource. Keep 209 open until in-app equip/preview, persistence, visual safety and browser acceptance are verified. No stable publication until Flow release gates pass.
