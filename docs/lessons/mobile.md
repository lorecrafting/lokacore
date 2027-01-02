# Mobile lessons

Hard-won lessons for `mobile/` and physical-device runs.

Since [2026-12-30](../decisions/owner-decision-way-to-release-2026-12-30.md) the app is built again on GitHub, by hand, and
then on the owner's iPhone. For everything else the [mobile pause](../decisions/owner-decision-web-first-mobile-pause-2026-10-05.md)
currently forbids Android/iOS development, builds and verification, including Debug
and Release Simulator sessions. Native procedures below apply only after the owner
resumes that work; retained results prove their recorded releases. The Node game
simulator remains an engine check, and isolated browser preview can exercise the
shared client. Neither closes deferred native proof or the known UI blur carry.

**Redaction**
- Never print or commit adb serials, iPhone UDID/ECID/serial/device name, team ID,
  certificate or provisioning identifiers, home/scratch/worktree paths or
  app-container UUIDs. Every capture script has a `redact()` covering them.

**expo-sqlite and React Native**
- The web notes below were found on 57.0.3; 57.0.7 ships the same `web/` files byte for byte, so they and the patch stand.
- `expo-sqlite` 57.0.3 on web: first-open WASM/OPFS initialization can outlast a synchronous
  worker request, so open asynchronously before the existing synchronous authority calls.
  Its worker also writes a sync result's byte length through `Uint8Array.set(Uint32Array)`,
  truncating responses over 255 bytes, and serializes Error objects without their messages,
  hiding SQLite corruption from Start over; it also allocated a 1 MB SharedArrayBuffer per sync
  call, exhausting Chrome's array-buffer memory within 30 s of play (the patch reuses one per
  worker). `mobile/app/patch-sqlite-web.cjs` guards and fixes that installed web file; remove
  the workaround only after browser action/reopen and
  corrupt-save recovery proofs on an updated SDK. The local page needs COOP/COEP headers
  for SharedArrayBuffer.
- A web page that grows as it is played (loka-1ygub): collect garbage twice over CDP, read `Performance.getMetrics`, then
  ask a heap snapshot what holds the oldest one. Two traps. Reanimated 4.5.1 calls the ref a view has when it unmounts,
  so a ref left off a later render is never told null. Skia 2.6.2's web canvas never frees its paints or its WebGL
  context (Shopify/react-native-skia#3924; the context is freed from 2.7.0, the paints from 2.8.0): what a picture was
  made from is let go by us (`snapshot.web.ts`), and about nine small nodes a curl stay until Skia is upgraded.
- The same Skia makes a new WebGL context at every draw of a still canvas (`__destroyWebGLContextAfterRender`) and keeps
  it, and a page is drawn again at each tick of the clock, four times a second: one status icon on a quiet page left 71
  contexts in 20 s (loka-egye0). A small still drawing is SVG in the browser (`StatusGlyph.web.tsx`,
  `HotbarGlyph.web.tsx`). Import such a pair with no ending: a lazy `import('./X.tsx')` beside an `X.web.tsx` fails in
  Metro's web page. Count nodes over CDP with no `getByRole` between two counts: it makes nodes of its own.
- expo-sqlite 57.0.3 on web: closing the database does not free Safari's OPFS save files; only ending
  the worker does (#789, #803).
- expo-sqlite 57.0.3 on web: the pool of save files is made once, six of them, and every save name keeps one for good; a
  full pool reads `Error code 14: unable to open database file`. The patch adds files when fewer than four are free, so
  a new save name (one per `kernel_api` in the author preview) never needs an old save deleted.
- expo-sqlite 57.0.3 on Android: opening the same database file twice gives both JS
  handles one native database, and garbage collection of either closes it. Symptom:
  `NativeDatabase.execSync` rejected, `NullPointerException`. Open each database once
  per process.
- expo-sqlite's transaction helpers (`withTransactionSync`,
  `withExclusiveTransactionAsync`) issue COMMIT themselves. To own the COMMIT point
  (fault injection, unknown-commit handling) run `BEGIN IMMEDIATE` / `COMMIT` /
  `ROLLBACK` yourself with `execSync` on one connection.
- The React Native Gradle plugin (`configureDevServerLocation`) writes the build
  machine's IPv4 address into every variant's `resources.arsc`, release included. Pass
  `-PreactNativeDevServerIp=localhost`. APKs then differ only in AGP's encrypted
  dependency-info signing block; the JS bundle, Hermes bytecode and source map are
  byte-identical across builds.
- Record the AGP version with the root `./gradlew buildEnvironment`, not
  `:app:buildEnvironment` (AGP sits on the root buildscript classpath).

<a id="performance"></a>
**Performance (R1, Pixel 3a, Hermes)**
- Copying a 190 KB state per step took 216 ms; structural sharing took under 1 ms.
- Per-action SQLite commits of only changed rows (about 190 bytes) took 6 to 11 ms p99 on the
  Pixel 3a; 1 to 3 ms on an M1 even for whole-state writes.
- A full canonical checkpoint of a 730 KB state took about 490 ms (not split into
  write/read/parse/encode); measure it split.
- Many timers due at one instant (Node on an M1, no phone yet): each due job copied every job row and
  rescanned them all. A proposal now copies `jobs` and `containers` once and writes on in its own copy
  (`runtime/apply.ts` `own`), and only its last composition counts the state's jobs. Decide and commit
  went from 1.6 to 0.5 s for 1,023 hourly restocks of one item and from 4.0 to 0.8 s for 1,023 of 7; one
  real hour away (50 game hours) with 300 restocks from 148 to 7 s.
- Finished job rows (Node on an M1, no phone yet): each decision walks every job row, so one Look took 0.08 ms with
  none kept, 1.0 ms with 1,712, 8.3 ms with 10,000 and 50 ms with 51,712. A finished job now leaves no row
  ([protocol](../system/protocol.md#composition)). Ten real hours away (500 game hours, in three absences) with 300
  hourly restocks went from 274 to 32 s, from 149,842 job rows to 300, from a 132 MB save to 47 MB (its receipts) and
  from 3.4 to 0.3 s to reopen.
- Old receipts (Node on an M1, no phone yet): a save now keeps the newest 1,000 and the older ones a reader needs
  ([save](../system/save.md#which-receipts-stay)). 3,000 random presses of the toolbox showcase: 22.5 to 12.0 MB, 6,773 to
  1,531 receipts; the median press took 0.2 to 0.4 ms longer of about 4. The 300 restocks above write only some 180 receipts
  an absence, of 89 KB each, so three absences still make 47 MB; twelve make 93 MB, not 186, growing 0.9 MB an
  absence instead of 15.5. A count bounds receipts, not bytes.

**Mobile builds**
- Iterate on the M1; CI builds are clean-build proof, not the edit loop. Measured 2026-09-24
  (Expo 57, arm64 release): Android clean 78 s (346 s first, with NDK), JS change 9 s; iOS
  `pod install` 23 s, clean `xcodebuild` 50 s, JS change 9 s; CI Android uncached job 6 min 15 s.
- `pod install` writes React Native codegen into `ios/build/generated`. Never
  `rm -rf ios/build` or use it as `-derivedDataPath`; rerun `pod install` if it is gone.

**Physical-device runs**
- After native work resumes, a slice's automated device rows follow the then-current
  [owner rule](../system/owner-rules.md). During the pause, those rows remain deferred.
- Until the first free product gate the only phone is the iPhone 11
  ([owner decision](../archive/decisions/owner-decision-android-descope-2026-09-30.md)). After
  that the owner can connect only one phone at a time: batch all work per phone; ask for a
  swap only when needed.
- A locked screen stops the app's JS. Check the lock state before a run; keep the app in
  the foreground; treat a lock or backgrounding as an invalid foreground performance run. A deliberate
  lifecycle test instead records the inactive interval and verifies saved absence on resume.
- Every wait on a device needs a timeout (for example 120 s per launch, a 10 minute
  progress watchdog). An unbounded `until grep …` loop hung for minutes once.
- The Android logcat ring buffer keeps lines from earlier runs; a stale progress marker
  once looked like a finished run. Match on the current process id or a run id.
- iOS: `xcode-select` may point at the Command Line Tools; set
  `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer` (no sudo). Signing uses the
  owner's free personal team (automatic signing); nothing paid, no EAS.
- iOS symbolication with `atos`: look up the return address minus 1, or it names the
  wrong function.

**iOS simulator**
- Xcode 27 exposes Simulator windows through DeviceHub (`com.apple.dt.Devices`); a missing
  standalone Simulator.app is not evidence that the Simulator runtime is missing. Use
  DeviceHub for the GUI and the installed Xcode developer directory for simctl.
- iOS 27 crashes at launch (SIGTRAP, `NoSceneLifecycleAdoption`) unless the app adopts the
  UIScene lifecycle. Expo 57 ships the scene delegate but its template does not wire it;
  `mobile/app/plugins/with-ios-scene.js` does, at every prebuild. Never hand-patch `ios/`.
- agent-device: its daemon keeps the environment it first started with; after setting
  `DEVELOPER_DIR`, run `agent-device daemon stop`. `open --relaunch` keeps the save.
  Fresh-install tests use a disposable isolated app/profile and save, after native work
  resumes. Never uninstall the owner's app or clear, replace or re-pin its save.
  For a bundle-change test, retain a byte witness of the disposable prior-release
  save and verify explicit pin mismatch refusal leaves its complete bytes unchanged.
  A fresh test run or confirmed Start over belongs only to the isolated test profile. The
  [forward-development rule](../decisions/owner-decision-forward-development-2026-10-05.md)
  permits current pins to advance while preserving that explicit refusal.
- The retained M1-B2 Release walk follows [Book navigation](../system/book-ui.md) and
  [M1-B2 native evidence](https://github.com/lorecrafting/lokacore/blob/f8513671ea7dd84d681876b2e36850129a4b0564/docs/evidence/2026-10-04-m1-b2-lifecycle/README.md), including status
  Contents, full NPC details, Conversation/Leave after departure, and saved continuation
  recovery. Copy exact current labels from `snapshot -i`; selectors with spaces are one
  shell argument, with their quotes inside. Keep map gestures below the scrolling page;
  use a page-text `gesture pan` for the reading scroll.
- A ScrollView drawn over other content blurs its text on iOS 27 (the system scroll edge effect); the NPC menu
  is a plain View for that reason.
- An `Animated.View` with a `transform` around the footer map's dot displaced the dot after the map tip went and
  the page changed (R6P Polish O-1), even with the transform at identity. The dot is now a `Disc` placed from state.
  After native work resumes, check a footer fix with a fresh install in the isolated
  test profile, the tip still showing: tap Map, then Back, and look at the dot.
- `xcrun simctl` cannot tap. A screenshot of a deeper UI state needs a temporary local
  edit that starts the app on that state; such shots are static and prove layout only,
  not navigation or gestures.
- An agent-device `scroll` can start its pan on the footer's map joystick and walk the
  character (R6P Polish note 5). Scroll the page with `gesture pan` from a point in the text.
- A story test of an override must plant a value the default cannot produce (polish batch 6): the
  `words` Control's pre-fill is the text table's own words, so a play test expecting them passes with the
  override removed. `stories/RoomPage.stories.tsx` `Reworded` plants a sentence that is not in the table.

**The author stack**
- Start it with `bin/author.sh`, and never as an agent background task. Two Pi sessions each launched
  a component directly under a `bg_run` timeout and both were killed mid-flight — a dev server never
  "completes", so any timeout kills it — and one left an orphaned child holding 19008. `bin/author.sh`
  is the whole fix: it names a port's holder before starting (`loka-wfrgk.99`) and its `trap` kills all
  three on exit. If a server must run in the background, give it no timeout and kill it by PID.
