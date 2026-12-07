# Build plan and acceptance checklist

## Minimum gift

A standalone, personalised light box that reacts to drumming, with at least three selectable effects and adjustable sensitivity or a sensible automatic threshold. No drum kit needed during development. No cloud, no subscriptions. Make it look finished, with a handmade enclosure and a simple printed instruction card. Do not buy a finished light as the main gift unless its electronics are meaningfully repurposed.

## Candidate A — RGB ESP32

- ESP32 board with supported audio-reactive firmware (verify exact module, available GPIO and flash).
- 3.3 V-compatible I2S digital microphone, e.g. INMP441; check microphone orientation, wiring and clipping at high sound levels.
- Short 5 V WS2812B-compatible strip or 8×8 matrix.
- Suitable 5 V USB supply, sized for LEDs plus ESP32; reuse only if compliant and adequately rated.
- 74AHCT125 or equivalent suitable 3.3-to-5 V data level shifter, data resistor (typically 330–470 ohms), supply capacitor (typically 500–1000 µF, rated above supply voltage), appropriate wires/connectors, insulation and enclosure. Add local decoupling per component documentation.
- Optional physical button using a suitable GPIO and internal pull-up.

Conceptual wiring: 5 V supply to LED power and suitable ESP32 power input (verify board input); all grounds common; ESP32 3.3 V to compatible microphone; I2S clock/word select/data between mic and ESP32; GPIO through level shifter and data resistor to LED DIN. Never feed 5 V into a 3.3 V GPIO. Confirm pinout against board documentation; no final pin map until hardware is chosen. Do not route matrix power through an ESP32 GPIO or undersized board traces. Avoid simultaneously connecting multiple power sources unless board design explicitly supports it.

A 64-pixel matrix at an assumed worst-case 60 mA/pixel could require 3.84 A for LEDs alone; exact current depends on pixels. Use a shorter strip or conservative software current limit and brightness, plus a supply and wiring rated for the actual possible load. Software limiting is not a substitute for correct wiring, protection and a rated supply. Do not use an ordinary 500 mA USB port for the full matrix.

Firmware path: compatible WLED audio-reactive build or original ESP32 firmware with local controls. Set LED count, current limit, microphone type and pins, sensitivity, and safe default brightness. Confirm supported firmware and license before copying code. Use a protected local configuration network; no internet exposure or hardcoded home credentials.

## Candidate B — micro:bit V2 fallback

Use the Go bundle, its built-in microphone and 5×5 red LED matrix. Create original MakeCode or MicroPython code: show a volume bar, expanding pulse and alternating pattern; A/B buttons change modes or sensitivity. Build a personalised enclosure that leaves the microphone unobstructed and buttons accessible. Use the supplied battery holder or supported USB power. No RGB promise on this route. Keep batteries and small parts enclosed.

## Checklist

### Procurement (8–9 Dec)
- [ ] Inventory spare boards, LEDs, wiring, suitable power adapters and enclosure material.
- [ ] Check Dubbo pickup, Australian stock and delivery dates; calculate complete cost.
- [ ] Select exact hardware and confirm voltage, power, pinout and firmware compatibility.
- [ ] Buy parts only after checking dispatch; fallback decision by 12 Dec.

### Prototype (10–12 Dec)
- [ ] Flash or load initial firmware; verify LED test pattern.
- [ ] Verify microphone responds to claps/tapping and quiet room returns to idle.
- [ ] Confirm supply current and temperature under maximum permitted load.
- [ ] Check fast percussion response and tune sensitivity; prevent continuous saturation.
- [ ] Demonstrate three modes and select the reliable implementation.

### Software (13–16 Dec)
- [ ] Spectrum or volume bars, bass/beat pulse and rainbow/colour response.
- [ ] Brightness, sensitivity and palette or mode adjustment.
- [ ] Local web interface for ESP32 if feasible; physical controls or micro:bit buttons as fallback.
- [ ] Safe startup/default settings; preserve settings if supported.
- [ ] Add reprogramming instructions, source/config export and restore procedure.
- [ ] Optional future features: hit counter (approximate), metronome, rhythm games, user-created patterns; defer until gift works.

### Assembly (17–19 Dec)
- [ ] Build a stable, personalised case with diffuser and mic opening.
- [ ] Secure wiring, insulate connections, cover exposed contacts and add cable strain relief.
- [ ] Keep small parts inaccessible; no mains wiring, no exposed conductors, no loose batteries.
- [ ] Avoid aggressive strobe effects; smooth fades and limit brightness.
- [ ] Add a physical off switch or accessible unplugging method.

### Acceptance (20–22 Dec)
- [ ] Starts from cold power-on and responds without internet.
- [ ] Works beside a simulated drum kit (tapping, clapping, recorded percussion).
- [ ] Responds to quiet and loud hits without excessive clipping or persistent false triggers.
- [ ] All modes and controls work; settings recover appropriately after power cycle.
- [ ] Run 30 minutes at normal brightness and worst permitted pattern; inspect temperatures, stability and current.
- [ ] No exposed wiring, sharp edges, loose parts, cable trip hazards or accessible hot components.
- [ ] Adult supervises initial setup; keep away from drum pedals, sticks, liquids and direct impact.
- [ ] Provide instructions to turn on, change mode, adjust sensitivity, turn off and reprogram.
- [ ] Record actual cost, hardware revision, firmware version and test results; do not mark tests passed without evidence.
- [ ] Final drum-kit sensitivity adjustment at handover.

23–24 December: contingency/wrap. Christmas Day: 25 December.

## Limits

Single microphone does not identify five individual drums reliably. Loud acoustic drums may overload inexpensive microphone modules; placement and gain matter. The earlier interactive chat mock-up was only a simulation, not device firmware. No hardware has been purchased or tested. Estimated assembly/programming time 3–5 hours for a simple standalone build, potentially longer if debugging or soldering is needed.
