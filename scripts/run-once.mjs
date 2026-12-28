import fs from 'node:fs/promises';
import path from 'node:path';
import { runNewsCycle } from '../src/core.js';

const dryRun = process.argv.includes('--dry-run');
const forceDigest =
  process.argv.includes('--force') ||
  String(process.env.FORCE_DIGEST || '').toLowerCase() === 'true';
const forceWeekly =
  process.argv.includes('--force-weekly') ||
  String(process.env.FORCE_WEEKLY || '').toLowerCase() === 'true';

const stateFile = path.resolve(process.env.STATE_FILE || 'state/seen.json');
const metaFile = path.resolve(process.env.META_FILE || 'state/meta.json');

async function readJson(filePath, fallback) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function writeJson(filePath, data) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

const result = await runNewsCycle({
  env: process.env,
  loadSeen: async () => {
    const data = await readJson(stateFile, []);
    return Array.isArray(data) ? data : [];
  },
  saveSeen: (list) => writeJson(stateFile, list),
  loadMeta: async () => readJson(metaFile, {}),
  saveMeta: (meta) => writeJson(metaFile, meta),
  dryRun,
  forceDigest,
  forceWeekly,
});

if (dryRun) {
  console.log(
    `[${result.mode}] Fetched ${result.fetchedTotal} items (${result.freshUnseenCount} fresh unseen).`
  );
  if (result.rssErrors?.length > 0) {
    console.warn('RSS errors:', result.rssErrors);
  }
  if (result.digestHtml) {
    console.log('\n--- DIGEST PREVIEW ---\n');
    console.log(result.digestHtml);
    console.log('\n(length:', result.digestHtml.length, 'chars)');
  } else if (result.posts) {
    for (const [idx, post] of result.posts.entries()) {
      console.log(`--- POST #${idx + 1} ---\n${post.html}\n`);
    }
  }
  if (result.weeklySummary?.html) {
    console.log('\n--- WEEKLY REPORT PREVIEW ---\n');
    console.log(result.weeklySummary.html);
  }
} else {
  console.log(JSON.stringify(result, null, 2));
  if (result.sendErrors?.length > 0) {
    process.exitCode = 1;
  }
}
