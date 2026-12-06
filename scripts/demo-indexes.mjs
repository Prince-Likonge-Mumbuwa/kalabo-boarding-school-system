// scripts/demo-indexes.mjs — builds firestore.demo.indexes.json for demo mode.
//
// The demo database must have the same indexes as the real database, or some
// screens cannot run their queries. The real database has indexes made in the
// Firebase console that are not in firestore.indexes.json, so this script
// joins:   the LIVE indexes of the real database (firebase firestore:indexes --json)
//        + the indexes in firestore.indexes.json
// and leaves out single-field entries (Firestore makes those by itself and
// refuses them as composite indexes).
//
// Used by deploy-demo-mode.bat:
//   node scripts/demo-indexes.mjs <live.json> firestore.indexes.json firestore.demo.indexes.json
import { readFileSync, writeFileSync } from 'node:fs';

const [livePath, filePath, outPath] = process.argv.slice(2);
if (!livePath || !filePath || !outPath) {
  console.error('usage: node scripts/demo-indexes.mjs <live.json> <indexes.json> <out.json>');
  process.exit(2);
}

const readSpec = p => {
  const raw = JSON.parse(readFileSync(p, 'utf8').replace(/^﻿/, ''));
  // `firebase ... --json` wraps the spec as { status, result }.
  const spec = raw && raw.result && (raw.result.indexes || raw.result.fieldOverrides) ? raw.result : raw;
  return { indexes: spec.indexes || [], fieldOverrides: spec.fieldOverrides || [] };
};

const live = readSpec(livePath);
const file = readSpec(filePath);

const key = ix =>
  JSON.stringify([ix.collectionGroup, ix.queryScope || 'COLLECTION', ix.density || '',
    (ix.fields || []).map(f => [f.fieldPath, f.order || '', f.arrayConfig || '', f.vectorConfig ? 'v' : ''])]);
const composite = ix => (ix.fields || []).filter(f => f.fieldPath !== '__name__').length >= 2 || (ix.fields || []).some(f => f.vectorConfig);

const seen = new Map();
for (const ix of [...live.indexes, ...file.indexes]) {
  if (!composite(ix)) continue;
  const clean = { collectionGroup: ix.collectionGroup, queryScope: ix.queryScope || 'COLLECTION', fields: ix.fields };
  if (ix.density) clean.density = ix.density;
  if (!seen.has(key(clean))) seen.set(key(clean), clean);
}
const overrides = new Map();
for (const o of [...live.fieldOverrides, ...file.fieldOverrides]) overrides.set(`${o.collectionGroup}|${o.fieldPath}`, o);

const out = { indexes: [...seen.values()], fieldOverrides: [...overrides.values()] };
writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n');
console.log(`demo indexes: ${out.indexes.length} composite (live ${live.indexes.length}, file ${file.indexes.length}), ${out.fieldOverrides.length} field overrides -> ${outPath}`);
