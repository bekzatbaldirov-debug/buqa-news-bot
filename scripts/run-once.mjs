import fs from 'node:fs/promises';
import path from 'node:path';
import { runNewsCycle } from '../src/core.js';

const dryRun = process.argv.includes('--dry-run');
const stateFile = path.resolve(process.env.STATE_FILE || 'state/seen.json');

async function loadSeen() {
  try {
    const raw = await fs.readFile(stateFile, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function saveSeen(list) {
  await fs.mkdir(path.dirname(stateFile), { recursive: true });
  await fs.writeFile(stateFile, JSON.stringify(list, null, 2) + '\n', 'utf8');
}

const result = await runNewsCycle({
  env: process.env,
  loadSeen,
  saveSeen,
  dryRun,
});

if (dryRun) {
  console.log(
    `Fetched ${result.fetchedTotal} items (${result.freshUnseenCount} fresh in last window).`
  );
  if (result.rssErrors.length > 0) {
    console.warn('RSS errors:', result.rssErrors);
  }
  console.log(`\nShowing ${result.posts.length} formatted Telegram posts:\n`);
  for (const [idx, post] of result.posts.entries()) {
    console.log(`--- POST #${idx + 1} ---`);
    console.log(post.html);
    console.log('');
  }
} else {
  console.log(JSON.stringify(result, null, 2));
  if (result.sendErrors.length > 0) {
    process.exitCode = 1;
  }
}
