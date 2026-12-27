#!/bin/sh
# Host and Node APIs must be type errors in the TS kernel: plant each one and require tsc to fail.
# Then plant a type error in a test file, in play/ and in elixir/ and require `npm run typecheck` to fail.
cd "$(dirname "$0")/../kernel/ts"
trap 'rm -f src/red_control.ts test/red_control.ts play/red_control.ts elixir/red_control.ts' EXIT
for probe in "fetch('x')" "setTimeout(() => 0, 1)" "process.env" "require('os')" "Buffer.from('x')" "performance.now()"; do
  echo "export const p = $probe;" > src/red_control.ts
  if npx tsc >/dev/null; then echo "tsc accepted $probe in the kernel"; exit 1; fi
done
echo "import 'node:fs';" > src/red_control.ts
if npx tsc >/dev/null; then echo "tsc accepted a node: import in the kernel"; exit 1; fi
echo "ok   kernel tsc rejects host and Node APIs"
rm src/red_control.ts
echo "export const n: number = 'x';" > test/red_control.ts
if npm run typecheck >/dev/null 2>&1; then echo "typecheck accepted a type error in a test file"; exit 1; fi
echo "ok   typecheck covers the tests"
rm test/red_control.ts
echo "export const n: number = 'x';" > play/red_control.ts
if npm run typecheck >/dev/null 2>&1; then echo "typecheck accepted a type error in play/"; exit 1; fi
echo "ok   typecheck covers play/"
rm play/red_control.ts
echo "export const n: number = 'x';" > elixir/red_control.ts
if npm run typecheck >/dev/null 2>&1; then echo "typecheck accepted a type error in elixir/"; exit 1; fi
echo "ok   typecheck covers elixir/"
rm elixir/red_control.ts
# Deleting admit() from step's path must not typecheck (Admitted brand, src/runtime/world.ts).
cp src/runtime/world.ts src/runtime/world.ts.orig
trap 'mv -f src/runtime/world.ts.orig src/runtime/world.ts' EXIT
sed -i.bak 's/admit(owner, \(rule([^)]*)\))/\1/' src/runtime/world.ts && rm src/runtime/world.ts.bak
if cmp -s src/runtime/world.ts src/runtime/world.ts.orig; then echo "admit plant did not apply"; exit 1; fi
if npx tsc >/dev/null; then echo "tsc accepted step without admit()"; exit 1; fi
echo "ok   step cannot skip admit()"
