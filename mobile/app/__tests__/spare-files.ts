// spare-files.ts over controlled native modules: expo's own cannot load in Node.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { corrupt } from '../../authority/local-story/store.ts';
import { webDb } from '../sqlite-web.ts';

const ts = createRequire(import.meta.url)('typescript');
const js = ts.transpileModule(readFileSync(new URL('../spare-files.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;

export function spareFiles(sqlite: object, fileSystem: object = {}) {
  const exports = {} as typeof import('../spare-files.ts');
  const modules: Record<string, object> = {
    'expo-sqlite': sqlite,
    'expo-file-system': fileSystem,
    '../authority/local-story/store.ts': { corrupt },
    './sqlite-web.ts': { webDb },
  };
  runInNewContext(js, { exports, require: (name: string) => modules[name] });
  return exports;
}
