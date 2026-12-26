import { DEFAULT_CONFIG } from './config.js';
import { fetchAllNews } from './rss.js';
import { translateItems } from './translate.js';
import { formatTelegramPost, sendTelegramMessage } from './telegram.js';

function getConfig(env = {}) {
  const strictEnv = env.STRICT_TICKER_FILTER;
  const strictTickerFilter =
    strictEnv === undefined
      ? DEFAULT_CONFIG.strictTickerFilter
      : String(strictEnv).toLowerCase() !== 'false';
  return {
    channelId: env.TELEGRAM_CHANNEL_ID || DEFAULT_CONFIG.channelId,
    maxPostsPerRun: Number(env.MAX_POSTS_PER_RUN || DEFAULT_CONFIG.maxPostsPerRun),
    initialSeedCount: Number(env.INITIAL_SEED_COUNT || DEFAULT_CONFIG.initialSeedCount),
    maxAgeMinutes: Number(env.MAX_AGE_MINUTES || DEFAULT_CONFIG.maxAgeMinutes),
    seenLimit: Number(env.SEEN_LIMIT || DEFAULT_CONFIG.seenLimit),
    strictTickerFilter,
    displayTimezone: env.DISPLAY_TZ || DEFAULT_CONFIG.displayTimezone,
    displayTzLabel: env.DISPLAY_TZ_LABEL || DEFAULT_CONFIG.displayTzLabel,
  };
}

function normalizeSeen(rawSeen) {
  if (!Array.isArray(rawSeen)) return [];
  return rawSeen.filter((e) => e && typeof e.id === 'string');
}

function mergeSeen(existing, added, limit) {
  const map = new Map();
  for (const entry of existing) {
    map.set(entry.id, entry.ts || Date.now());
  }
  for (const entry of added) {
    map.set(entry.id, entry.ts || Date.now());
  }
  return Array.from(map.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id, ts]) => ({ id, ts }));
}

export async function runNewsCycle({ env = {}, loadSeen, saveSeen, dryRun = false }) {
  const config = getConfig(env);
  const now = Date.now();
  const minPubTs = now - config.maxAgeMinutes * 60 * 1000;

  const { items: rawItems, errors: rssErrors } = await fetchAllNews();
  const items = config.strictTickerFilter
    ? rawItems.filter((item) => item.matchedDirectly)
    : rawItems;
  const seenList = normalizeSeen(await loadSeen());
  const seenIds = new Set(seenList.map((x) => x.id));
  const isFirstRun = seenList.length === 0;

  let toSend = [];
  let extraSeenToMark = [];

  const freshUnseen = items.filter(
    (item) => !seenIds.has(item.id) && !seenIds.has(item.link) && item.pubTs >= minPubTs
  );

  if (isFirstRun) {
    // Seed run: send only the newest N items so we never spam the channel on launch,
    // and mark all currently fetched items as seen.
    const sortedFresh = items.slice(0, Math.max(config.initialSeedCount, 1));
    toSend = sortedFresh.reverse(); // chronological order
    extraSeenToMark = items.map((x) => ({ id: x.id, ts: x.pubTs }));
  } else {
    // Regular 10-min run: pick oldest-first up to maxPostsPerRun so remaining wait for next tick.
    const chronological = freshUnseen.slice().sort((a, b) => a.pubTs - b.pubTs);
    toSend = chronological.slice(0, config.maxPostsPerRun);
  }

  let translated = [];
  if (toSend.length > 0) {
    translated = await translateItems(toSend, env);
  }

  const posts = translated.map((item) => ({
    item,
    html: formatTelegramPost(item, config),
  }));

  const sent = [];
  const sendErrors = [];

  if (!dryRun && posts.length > 0) {
    const token = env.TELEGRAM_BOT_TOKEN;
    if (!token) {
      throw new Error('TELEGRAM_BOT_TOKEN is not set');
    }

    for (const post of posts) {
      try {
        const res = await sendTelegramMessage(token, config.channelId, post.html);
        sent.push({
          id: post.item.id,
          ts: post.item.pubTs,
          messageId: res.message_id,
          tags: post.item.tags,
          titleRu: post.item.titleRu,
        });
      } catch (err) {
        sendErrors.push({
          id: post.item.id,
          title: post.item.title,
          error: err.message,
        });
      }
    }

    const updatedSeen = mergeSeen(
      seenList,
      [
        ...extraSeenToMark,
        ...sent.map((x) => ({ id: x.id, ts: x.ts })),
        ...sent.map((x) => ({ id: posts.find((p) => p.item.id === x.id)?.item.link, ts: x.ts })).filter((x) => x.id),
      ],
      config.seenLimit
    );
    await saveSeen(updatedSeen);
  } else if (!dryRun && isFirstRun && extraSeenToMark.length > 0) {
    await saveSeen(mergeSeen(seenList, extraSeenToMark, config.seenLimit));
  }

  return {
    channelId: config.channelId,
    isFirstRun,
    dryRun,
    fetchedTotal: items.length,
    freshUnseenCount: freshUnseen.length,
    preparedCount: posts.length,
    sentCount: sent.length,
    rssErrors,
    sendErrors,
    posts: dryRun ? posts : undefined,
    sent,
    checkedAt: new Date(now).toISOString(),
  };
}
