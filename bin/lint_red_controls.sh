#!/bin/sh
# Plant one violation per ast-grep rule at the real paths and require `ast-grep scan` to
# report every rule. `ast-grep test` proves the rule logic; this proves the `files:` globs.
set -u
cd "$(dirname "$0")/.."
case "${1-}" in '') core_only=0 ;; --core-only) core_only=1 ;; *) echo "unknown option: $1" >&2; exit 2 ;; esac
# Mobile plants are .tsx and the kernel plant is .ts, so both file types are proven covered.
planted="lib/loka/core/red_control.ex kernel/ts/src/red_control.ts kernel/ts/src/foundation/red_control.ts kernel/ts/test/red_control.test.ts"
[ "$core_only" -eq 1 ] || planted="$planted mobile/app/.storybook/picker/red_control.tsx mobile/packages/ui/red_control.tsx mobile/features/story/red_control.tsx mobile/features/realm/red_control.tsx mobile/authority/local-story/red_control.ts mobile/app/book/red_control.tsx mobile/app/author/build/red_control.tsx"
mkdir -p lib/loka/core
cp kernel/ts/src/runtime/world.ts kernel/ts/src/runtime/world.ts.red
cp kernel/ts/src/mechanics/movement/rule.ts kernel/ts/src/mechanics/movement/rule.ts.red
[ "$core_only" -eq 1 ] || cp mobile/packages/game-view/session.ts mobile/packages/game-view/session.ts.red
[ "$core_only" -eq 1 ] || cp mobile/app/.storybook/picker/overlay.ts mobile/app/.storybook/picker/overlay.ts.red
[ "$core_only" -eq 1 ] || cp mobile/app/book/words.ts mobile/app/book/words.ts.red
[ "$core_only" -eq 1 ] || cp mobile/app/App.tsx mobile/app/App.tsx.red
[ "$core_only" -eq 1 ] || cp mobile/app/book/DiscoveredMap.tsx mobile/app/book/DiscoveredMap.tsx.red
[ "$core_only" -eq 1 ] || cp mobile/app/book/sections.tsx mobile/app/book/sections.tsx.red
[ "$core_only" -eq 1 ] || cp mobile/app/author/build/itempage.tsx mobile/app/author/build/itempage.tsx.red
cleanup() {
  rm -f $planted
  rmdir lib/loka/core 2>/dev/null
  mv kernel/ts/src/runtime/world.ts.red kernel/ts/src/runtime/world.ts
  mv kernel/ts/src/mechanics/movement/rule.ts.red kernel/ts/src/mechanics/movement/rule.ts
  [ "$core_only" -eq 1 ] || mv mobile/packages/game-view/session.ts.red mobile/packages/game-view/session.ts
  [ "$core_only" -eq 1 ] || mv mobile/app/.storybook/picker/overlay.ts.red mobile/app/.storybook/picker/overlay.ts
  [ "$core_only" -eq 1 ] || mv mobile/app/book/words.ts.red mobile/app/book/words.ts
  [ "$core_only" -eq 1 ] || mv mobile/app/App.tsx.red mobile/app/App.tsx
  [ "$core_only" -eq 1 ] || mv mobile/app/book/DiscoveredMap.tsx.red mobile/app/book/DiscoveredMap.tsx
  [ "$core_only" -eq 1 ] || mv mobile/app/book/sections.tsx.red mobile/app/book/sections.tsx
  [ "$core_only" -eq 1 ] || mv mobile/app/author/build/itempage.tsx.red mobile/app/author/build/itempage.tsx
}
trap cleanup EXIT
echo 'defmodule Loka.Core.RedControl do def x, do: File.read!("x") end' > lib/loka/core/red_control.ex
printf 'export const t = Date.now();\nexport const decide = () => 0;\n' > kernel/ts/src/red_control.ts
# The test-only checks back in the app.
echo "import { check } from './runtime/invariants.ts';" >> kernel/ts/src/red_control.ts
# Astra's A2 counterexamples too: an aliased Object.assign, Function I/O, JSON.parse any.
printf "import { readFileSync } from 'node:fs';\nexport const f = (w) => { w.state.clock = 1; };\nconst { assign } = Object;\nFunction('x')();\nconst p = JSON.parse('{}');\n" >> kernel/ts/src/mechanics/movement/rule.ts
# Realm seams rule 1: a new World actor read in a mechanic.
echo 'export const z = world.character;' >> kernel/ts/src/mechanics/movement/rule.ts
# Foundation must not import the runtime, even as types.
printf "import type { World } from '../runtime/decision.ts';\n" > kernel/ts/src/foundation/red_control.ts
# A kernel test cast outside test/harness.ts, in a file with no baseline (bin/check_as_never.sh).
echo 'export const c = x as never;' > kernel/ts/test/red_control.test.ts
# Review F2: an inline rule registered in RULES.
sed -i.bak 's/  movement: movement.decide,/  movement: (w) => w,/' kernel/ts/src/runtime/world.ts && rm kernel/ts/src/runtime/world.ts.bak
# The shared and realm plants are a template-literal require and a require.resolve only, so their
# rules are reported only if module-specifier sees those forms.
if [ "$core_only" -eq 0 ]; then
echo "const a = require(\`../../authority/local-story\`);" > mobile/packages/ui/red_control.tsx
printf "const b = () => import('../realm');\nimport { k } from '../../../kernel/ts/src';\nexport const P = () => <>{k}</>;\n" > mobile/features/story/red_control.tsx
echo "require.resolve('../story');" > mobile/features/realm/red_control.tsx
# The presenter split: a display line in the authority; the renderer reaching the authority and a phone
# API; session.ts importing an engine (its backup is restored on exit).
printf '%s\n' "export const said = 'You are too tired.';" 'export const go = `Go ${d}`;' "export const f = (s) => s; f('You are too tired.');" "export const g = formatter.runSync('You are too tired.');" > mobile/authority/local-story/red_control.ts
printf "import { openGame } from '../../authority/local-story/session.ts';\nimport Storage from 'expo-sqlite/kv-store';\nimport * as RN from 'react-native';\nimport { default as D } from 'react-native';\nimport c from './metro.config.js';\nimport { phone } from './App.tsx';\nexport const S = [openGame, Storage, RN, D, c, phone];\n" > mobile/app/book/red_control.tsx
# A literal Control label (mobile-book-labels).
echo "export const L = <Control label=\"Leave\" />;" >> mobile/app/book/red_control.tsx
# A reason note drawn by the page (mobile-book-reason-note).
echo "export const N = <Text>{why(e, text)}</Text>;" >> mobile/app/book/red_control.tsx
# A raw colour and font size in a Book component.
echo "export const raw = { color: '#7b2d20', fontSize: 17 };" >> mobile/app/book/red_control.tsx
# React Native's own Text, scaled twice by the system (mobile-book-text).
echo "import { Text as T } from 'react-native';" >> mobile/app/book/red_control.tsx
# A box that bleeds over the next one, as Tap once did (mobile-book-bleed-only-tap).
echo "export const bleed = { marginBottom: -space.md };" >> mobile/app/book/red_control.tsx
# The builder reached from a Book file other than Text.tsx (mobile-book-author-seam).
echo "import { install } from '../author/build/seam.ts';" >> mobile/app/book/red_control.tsx
# The builder's kernel reach: kernel/ts/play passes in author/build (line 1), kernel/ts/src there
# does not (line 2), and kernel/ts/play anywhere else in the app does not (the Book plant's last line).
printf "import { editor } from '../../../../kernel/ts/play/mapedit.ts';\nimport { decide } from '../../../../kernel/ts/src/index.ts';\n" > mobile/app/author/build/red_control.tsx
echo "import { editor } from '../../../kernel/ts/play/mapedit.ts';" >> mobile/app/book/red_control.tsx
# A quiet page laying itself out (mobile-build-quiet-pages).
echo "import { View } from 'react-native';" >> mobile/app/author/build/itempage.tsx
# The seam installed outside author code, in a release path (mobile-author-seam-owner).
echo "import { authorSeam } from './book/Text.tsx'; authorSeam.line = (p) => ({ ...p, accessibilityHint: 'x' });" >> mobile/app/App.tsx
echo "import type { World } from '../../../kernel/ts/src/index.ts';" >> mobile/packages/game-view/session.ts
# The picker: a book/ import and a raw colour on the manager side; a third colour in the overlay.
printf "import { color } from '../../book/tokens.ts';\nexport const raw = { border: '1px solid #7b2d20', c: color };\n" > mobile/app/.storybook/picker/red_control.tsx
echo 'layer.style.cssText = `background:#7b2d20`;' >> mobile/app/.storybook/picker/overlay.ts
# A colon-label log line (mobile-book-log-prose).
echo 'export const learnedLine = (label: string) => `${label}: learned`;' >> mobile/app/book/words.ts
# An action card on the Map drawing (mobile-book-map-no-actions).
echo 'export const card = <ActionCard b={b} press={press} />;' >> mobile/app/book/DiscoveredMap.tsx
# A Where card back on the Map page (mobile-book-map-page-no-actions).
echo 'function MapPage() { return <ActionCard b={b} press={press} />; }' >> mobile/app/book/sections.tsx
echo 'export const v = { duration: 300 };' >> mobile/app/book/sections.tsx
fi
if [ "$core_only" -eq 1 ]; then
  out=$(ast-grep scan --error --filter '^(elixir-kernel-pure|ts-.*)$' lib/loka/core kernel/ts/src kernel/ts/test 2>&1)
else
  out=$(ast-grep scan --error . mobile/app/.storybook 2>&1) # hidden directories only when named
fi
status=0
# Rules and their test cases both name the ids, so a deleted rule file is reported too.
for rule in $(ls lint/rules lint/tests | sed -nE 's/(-test)?\.yml$//p' | sort -u); do
  [ "$core_only" -eq 0 ] || { case "$rule" in mobile-*) continue ;; esac; }
  if printf '%s' "$out" | grep -q "error\[$rule\]"; then echo "ok   $rule"; else echo "FAIL $rule not reported"; status=1; fi
done
if [ "$core_only" -eq 0 ]; then
  kernel=$(ast-grep scan --format github --filter '^mobile-(builder-kernel-play|kernel-via-local-story)$' mobile/app/author/build/red_control.tsx mobile/app/book/red_control.tsx 2>/dev/null | sed -nE 's/.*file=mobile\/app\/([^,]*),line=([0-9]+).*title=([a-z-]+).*/\1:\2 \3/p' | sort | tr '\n' ' ')
  book=$(grep -c '' mobile/app/book/red_control.tsx)
  want="author/build/red_control.tsx:2 mobile-builder-kernel-play book/red_control.tsx:$book mobile-kernel-via-local-story "
  if [ "$kernel" = "$want" ]; then echo "ok   builder kernel/ts/play only"; else echo "FAIL builder kernel reach: got '$kernel', want '$want'"; status=1; fi
  # Build draws with the Book's tokens: its raw colour is the Book rule's too (loka-hcnlh.145).
  echo "const raw = { color: '#fff' };" > mobile/app/author/build/red_control.tsx
  if ast-grep scan --filter '^mobile-book-raw-values$' mobile/app/author/build/red_control.tsx 2>&1 | grep -q 'error\[mobile-book-raw-values\]'; then echo "ok   Build raw colour"; else echo "FAIL Build raw colour not reported"; status=1; fi
fi
if sh bin/check_as_never.sh >/dev/null; then echo "FAIL check_as_never passed the planted cast"; status=1; else echo "ok   check_as_never"; fi
exit $status
