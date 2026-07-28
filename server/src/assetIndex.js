import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dataDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const dbFile = path.join(dataDir, 'assets.json');

/**
 * Searchable metadata lives here instead of on the S3 objects themselves:
 * S3 has no way to query by tag/title, and ListObjects only matches key prefixes.
 * Swap this file for DynamoDB/Postgres when you outgrow a single server.
 */
let cache = null;
let writeQueue = Promise.resolve();

async function load() {
  if (cache) return cache;
  try {
    cache = JSON.parse(await fs.readFile(dbFile, 'utf8'));
  } catch {
    cache = [];
  }
  return cache;
}

function persist() {
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(dataDir, { recursive: true });
    await fs.writeFile(dbFile, JSON.stringify(cache, null, 2));
  });
  return writeQueue;
}

export async function addAsset(asset) {
  const assets = await load();
  assets.unshift(asset);
  await persist();
  return asset;
}

export async function getAsset(id) {
  const assets = await load();
  return assets.find((a) => a.id === id) || null;
}

export async function removeAsset(id) {
  const assets = await load();
  const i = assets.findIndex((a) => a.id === id);
  if (i === -1) return null;
  const [removed] = assets.splice(i, 1);
  await persist();
  return removed;
}

/** Free-text match across title, filename and tags, newest first. */
export async function searchAssets({ q = '', tag = '', limit = 60, offset = 0 }) {
  const assets = await load();
  const needle = q.trim().toLowerCase();
  const wantedTag = tag.trim().toLowerCase();

  const matched = assets.filter((a) => {
    if (wantedTag && !a.tags.includes(wantedTag)) return false;
    if (!needle) return true;
    return (
      a.title.toLowerCase().includes(needle) ||
      a.originalName.toLowerCase().includes(needle) ||
      a.tags.some((t) => t.includes(needle))
    );
  });

  return { total: matched.length, items: matched.slice(offset, offset + limit) };
}

export async function allTags() {
  const assets = await load();
  const counts = new Map();
  for (const a of assets) {
    for (const t of a.tags) counts.set(t, (counts.get(t) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}
