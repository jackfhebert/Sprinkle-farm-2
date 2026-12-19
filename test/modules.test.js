// Every browser script has to load. A clash or a typo in one import line
// stops a whole page (the farm's buttons all go dead), and the other tests
// only load the pure rules, so check every file here: it parses, and every
// name it imports from another of our files is really exported there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
function jsFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? jsFiles(join(dir, d.name)) : d.name.endsWith('.js') ? [join(dir, d.name)] : []);
}
const FILES = jsFiles(join(ROOT, 'js'));

test('every script parses (no clashing names, no typos)', () => {
  for (const f of FILES) {
    try {
      execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
    } catch (e) {
      assert.fail(`${f.slice(ROOT.length + 1)} doesn't parse:\n${String(e.stderr).split('\n').slice(0, 5).join('\n')}`);
    }
  }
});

test('every name a script imports from our own files is exported there', async () => {
  const exportsOf = new Map();
  const IMPORT = /import\s*\{([^}]*)\}\s*from\s*['"](\.[^'"]+)['"]/g;
  for (const f of FILES) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(IMPORT)) {
      const target = resolve(dirname(f), m[2]);
      if (!exportsOf.has(target)) {
        // modules that need a browser to load are skipped (their files still parse, above)
        exportsOf.set(target, await import(pathToFileURL(target).href).then((mod) => new Set(Object.keys(mod)), () => null));
      }
      const have = exportsOf.get(target);
      if (!have) continue;
      for (const part of m[1].split(',')) {
        const name = part.trim().split(/\s+as\s+/)[0].trim();
        if (name) assert.ok(have.has(name), `${f.slice(ROOT.length + 1)} imports ${name} from ${m[2]}, which doesn't export it`);
      }
    }
  }
});
