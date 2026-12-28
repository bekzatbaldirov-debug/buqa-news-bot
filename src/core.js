import { DEFAULT_CONFIG } from './config.js';
import { fetchAllNews } from './rss.js';
import { translateItems } from './translate.js';
import {
  formatTelegramDigest,
  formatTelegramPost,
  sendTelegramMessage,
} from './telegram.js';
import { buildWeeklyBasketReport } from './weekly.js';

function getConfig(env = {}) {
  const strictEnv = env.STRICT_TICKER_FILTER;
  const strictTickerFilter =
    strictEnv === undefined
      ? DEFAULT_CONFIG.strictTickerFilter
      : String(strictEnv).toLowerCase() !== 'false';
  const mode = (env.BOT_MODE || DEFAULT_CONFIG.mode).toLowerCase();
  return {
    channelId: env.TELEGRAM_CHANNEL_ID || DEFAULT_CONFIG.channelId,
    mode: mode === 'single' ? 'single' : 'digest',
    digestIntervalMinutes: Number(
      env.DIGEST_INTERVAL_MINUTES || DEFAULT_CONFIG.digestIntervalMinutes
    ),
    digestMaxItems: Number(env.DIGEST_MAX_ITEMS || DEFAULT_CONFIG.digestMaxItems),
    digestMaxPerTicker: Number(
      env.DIGEST_MAX_PER_TICKER || DEFAULT_CONFIG.digestMaxPerTicker
    ),
    digestLookbackMinutes: Number(
      env.DIGEST_LOOKBACK_MINUTES || DEFAULT_CONFIG.digestLookbackMinutes
    ),
    maxPostsPerRun: Number(env.MAX_POSTS_PER_RUN || DEFAULT_CONFIG.maxPostsPerRun),
    initialSeedCount: Number(env.INITIAL_SEED_COUNT || DEFAULT_CONFIG.initialSeedCount),
    maxAgeMinutes: Number(env.MAX_AGE_MINUTES || DEFAULT_CONFIG.maxAgeMinutes),
    seenLimit: Number(env.SEEN_LIMIT || DEFAULT_CONFIG.seenLimit),
    weeklyIntervalDays: Number(
      env.WEEKLY_INTERVAL_DAYS || DEFAULT_CONFIG.weeklyIntervalDays
    ),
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

function selectDigestItems(candidates, maxItems, maxPerTicker) {
  // Candidates sorted newest-first; diversify by primary ticker so no single stock hogs the digest
  const sorted = candidates.slice().sort((a, b) => b.pubTs - a.pubTs);
  const picked = [];
  const tickerCounts = new Map();
  const deferred = [];

  for (const item of sorted) {
    if (picked.length >= maxItems) break;
    const primary = item.tags?.[0] || '#Рынок';
    const count = tickerCounts.get(primary) || 0;
    if (count < maxPerTicker) {
      picked.push(item);
      tickerCounts.set(primary, count + 1);
    } else {
      deferred.push(item);
    }
  }

  for (const item of deferred) {
    if (picked.length >= maxItems) break;
    picked.push(item);
  }

  return picked;
}

export async function runNewsCycle({
  env = {},
  loadSeen,
  saveSeen,
  loadMeta = async () => ({}),
  saveMeta = async () => {},
  dryRun = false,
  forceDigest = false,
  forceWeekly = false,
}) {
  const config = getConfig(env);
  const now = Date.now();
  const meta = (await loadMeta()) || {};
  let metaChanged = false;

  // 1) Optional weekly equal-weighted basket report (runs independently once every 7 days)
  let weeklySummary = null;
  const weeklyIntervalMs = config.weeklyIntervalDays * 24 * 60 * 60 * 1000;
  const lastWeeklyTs = Number(meta.lastWeeklyTs || 0);
  const weeklyDue = forceWeekly || now - lastWeeklyTs >= weeklyIntervalMs - 30 * 60 * 1000;

  if (weeklyDue) {
    const report = await buildWeeklyBasketReport();
    if (report.activeCount > 0 && report.html) {
      if (dryRun) {
        weeklySummary = {
          sent: false,
          dryRun: true,
          activeCount: report.activeCount,
          errors: report.errors,
          html: report.html,
        };
      } else {
        const token = env.TELEGRAM_BOT_TOKEN;
        if (!token) throw new Error('TELEGRAM_BOT_TOKEN is not set');
        try {
          const msg = await sendTelegramMessage(token, config.channelId, report.html, {
            disableWebPagePreview: true,
          });
          meta.lastWeeklyTs = now;
          metaChanged = true;
          weeklySummary = {
            sent: true,
            messageId: msg.message_id,
            activeCount: report.activeCount,
            errors: report.errors,
          };
        } catch (err) {
          weeklySummary = {
            sent: false,
            error: err.message,
            activeCount: report.activeCount,
          };
        }
      }
    }
  }

  // 2) Digest mode: 1 compact summary every 4 hours (6 posts/day total)
  if (config.mode === 'digest') {
    const lastDigestTs = Number(meta.lastDigestTs || 0);
    // 5-minute grace window so a tick at 3h57m still publishes on schedule
    const intervalMs = Math.max(0, config.digestIntervalMinutes - 5) * 60 * 1000;
    const elapsedMs = now - lastDigestTs;
    const digestDue = forceDigest || !lastDigestTs || elapsedMs >= intervalMs;

    if (!digestDue && !dryRun) {
      if (metaChanged) await saveMeta(meta);
      const nextInMin = Math.ceil((intervalMs - elapsedMs) / 60000);
      return {
        channelId: config.channelId,
        mode: 'digest',
        skipped: true,
        reason: `Next digest due in ~${nextInMin} min`,
        lastDigestAt: lastDigestTs ? new Date(lastDigestTs).toISOString() : null,
        weeklySummary,
        checkedAt: new Date(now).toISOString(),
      };
    }

    const lookbackMin = Math.max(config.digestLookbackMinutes, config.digestIntervalMinutes);
    const minPubTs = now - lookbackMin * 60 * 1000;
    const { items: rawItems, errors: rssErrors } = await fetchAllNews();
    const items = config.strictTickerFilter
      ? rawItems.filter((item) => item.matchedDirectly)
      : rawItems;

    const seenList = normalizeSeen(await loadSeen());
    const seenIds = new Set(seenList.map((x) => x.id));
    const freshUnseen = items.filter(
      (item) => !seenIds.has(item.id) && !seenIds.has(item.link) && item.pubTs >= minPubTs
    );

    const picked = selectDigestItems(
      freshUnseen,
      config.digestMaxItems,
      config.digestMaxPerTicker
    );

    let translated = [];
    if (picked.length > 0) {
      translated = await translateItems(picked, env, { titlesOnly: true });
    }

    const digestHtml =
      translated.length > 0 ? formatTelegramDigest(translated, config, now) : null;

    const sent = [];
    const sendErrors = [];

    if (!dryRun && digestHtml) {
      const token = env.TELEGRAM_BOT_TOKEN;
      if (!token) throw new Error('TELEGRAM_BOT_TOKEN is not set');
      try {
        const res = await sendTelegramMessage(token, config.channelId, digestHtml, {
          disableWebPagePreview: true,
        });
        sent.push({
          messageId: res.message_id,
          itemCount: translated.length,
          titlesRu: translated.map((t) => `${(t.tags || [])[0] || ''} ${t.titleRu}`),
        });
        // Mark all picked items as seen (plus extra recent items so stale ones don't pile up)
        const updatedSeen = mergeSeen(
          seenList,
          [
            ...freshUnseen.map((x) => ({ id: x.id, ts: x.pubTs })),
            ...freshUnseen.map((x) => ({ id: x.link, ts: x.pubTs })),
          ],
          config.seenLimit
        );
        await saveSeen(updatedSeen);
        meta.lastDigestTs = now;
        metaChanged = true;
      } catch (err) {
        sendErrors.push({ error: err.message });
      }
    }

    if (!dryRun && metaChanged) {
      await saveMeta(meta);
    }

    return {
      channelId: config.channelId,
      mode: 'digest',
      dryRun,
      fetchedTotal: items.length,
      freshUnseenCount: freshUnseen.length,
      preparedCount: translated.length,
      sentCount: sent.length,
      rssErrors,
      sendErrors,
      sent,
      digestHtml: dryRun ? digestHtml : undefined,
      weeklySummary,
      checkedAt: new Date(now).toISOString(),
    };
  }

  // 3) Legacy single-post mode (when BOT_MODE=single)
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
    const sortedFresh = items.slice(0, Math.max(config.initialSeedCount, 1));
    toSend = sortedFresh.reverse();
    extraSeenToMark = items.map((x) => ({ id: x.id, ts: x.pubTs }));
  } else {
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
    if (!token) throw new Error('TELEGRAM_BOT_TOKEN is not set');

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
        ...sent
          .map((x) => ({
            id: posts.find((p) => p.item.id === x.id)?.item.link,
            ts: x.ts,
          }))
          .filter((x) => x.id),
      ],
      config.seenLimit
    );
    await saveSeen(updatedSeen);
  } else if (!dryRun && isFirstRun && extraSeenToMark.length > 0) {
    await saveSeen(mergeSeen(seenList, extraSeenToMark, config.seenLimit));
  }

  if (!dryRun && metaChanged) {
    await saveMeta(meta);
  }

  return {
    channelId: config.channelId,
    mode: 'single',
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
    weeklySummary,
    checkedAt: new Date(now).toISOString(),
  };
}
