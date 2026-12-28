import { FEED_GROUPS, GOOGLE_NEWS_QUERIES, TAG_RULES } from './config.js';

const USER_AGENT =
  'Mozilla/5.0 (compatible; BuqaNewsBot/1.0; +https://t.me/buqa_news)';

function decodeHtmlEntities(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)));
}

function stripTags(str = '') {
  return str.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractTag(block, tagName) {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(re);
  return match ? decodeHtmlEntities(match[1].trim()) : '';
}

function cleanLink(rawUrl = '') {
  try {
    const u = new URL(rawUrl);
    u.searchParams.delete('.tsrc');
    u.searchParams.delete('tsrc');
    u.searchParams.delete('utm_source');
    u.searchParams.delete('utm_medium');
    u.searchParams.delete('utm_campaign');
    const qs = u.searchParams.toString();
    return `${u.origin}${u.pathname}${qs ? `?${qs}` : ''}`;
  } catch {
    return rawUrl.trim();
  }
}

function extractSourceLabel(link = '') {
  try {
    const host = new URL(link).hostname.replace(/^www\./, '').toLowerCase();
    const map = {
      'finance.yahoo.com': 'Yahoo Finance',
      'reuters.com': 'Reuters',
      'bloomberg.com': 'Bloomberg',
      'cnbc.com': 'CNBC',
      'wsj.com': 'WSJ',
      'ft.com': 'Financial Times',
      'barrons.com': "Barron's",
      'marketwatch.com': 'MarketWatch',
      'thestreet.com': 'TheStreet',
      'fool.com': 'Motley Fool',
      'seekingalpha.com': 'Seeking Alpha',
      'investing.com': 'Investing.com',
      '247wallst.com': '24/7 Wall St',
      'benzinga.com': 'Benzinga',
      'investors.com': "Investor's Business Daily",
      'tipranks.com': 'TipRanks',
      'zacks.com': 'Zacks',
      'stockanalysis.com': 'Stock Analysis',
      'barchart.com': 'Barchart',
      'decrypt.co': 'Decrypt',
      'techcrunch.com': 'TechCrunch',
      'theverge.com': 'The Verge',
      'quartz.com': 'Quartz',
      'qz.com': 'Quartz',
      'businessinsider.com': 'Business Insider',
      'forbes.com': 'Forbes',
    };
    return map[host] || host;
  } catch {
    return 'Источник';
  }
}

function detectTags(title, description, fallbackTag) {
  const haystack = `${title} ${description}`;
  const found = [];
  for (const rule of TAG_RULES) {
    if (rule.names.some((re) => re.test(haystack))) {
      found.push(rule.tag);
    }
    if (found.length >= 4) break;
  }
  return {
    tags: found.length > 0 ? found : [fallbackTag],
    matchedDirectly: found.length > 0,
  };
}

function parseRssItems(xml, fallbackTag) {
  const items = [];
  const itemRegex = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  let match;
  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1];
    const title = stripTags(extractTag(block, 'title'));
    const description = stripTags(extractTag(block, 'description'));
    const rawLink = extractTag(block, 'link');
    const link = cleanLink(rawLink);
    const guid = extractTag(block, 'guid') || link || title;
    const pubDateStr = extractTag(block, 'pubDate');
    const pubTs = pubDateStr ? Date.parse(pubDateStr) : Date.now();

    if (!title || !link) continue;

    const sourceTag = extractTag(block, 'source');
    const source = sourceTag ? stripTags(sourceTag) : extractSourceLabel(link);

    // Strip redundant " - Publisher" suffix added by Google News RSS titles
    const cleanTitle =
      sourceTag && title.endsWith(` - ${sourceTag}`)
        ? title.slice(0, -(` - ${sourceTag}`).length).trim()
        : title;

    // Skip generic Yahoo boilerplate or Google News echoed titles
    const cleanDesc =
      description &&
      description.toLowerCase() !== cleanTitle.toLowerCase() &&
      !description.startsWith(cleanTitle.slice(0, 40))
        ? description.slice(0, 360)
        : '';

    const { tags, matchedDirectly } = detectTags(cleanTitle, cleanDesc, fallbackTag);

    items.push({
      id: guid,
      title: cleanTitle,
      description: cleanDesc,
      link,
      source,
      pubTs: Number.isFinite(pubTs) ? pubTs : Date.now(),
      tags,
      matchedDirectly,
      fallbackTag,
    });
  }
  return items;
}

async function fetchWithRetry(url, label, attempts = 2) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'application/rss+xml, application/xml, text/xml;q=0.9',
        },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        lastErr = new Error(`${label} returned HTTP ${res.status}`);
        if (res.status >= 500 || res.status === 429) {
          await new Promise((r) => setTimeout(r, 400 * (i + 1)));
          continue;
        }
        throw lastErr;
      }
      return await res.text();
    } catch (err) {
      lastErr = err;
      if (i + 1 < attempts) {
        await new Promise((r) => setTimeout(r, 400 * (i + 1)));
      }
    }
  }
  throw lastErr;
}

export async function fetchAllNews() {
  const yahooTasks = FEED_GROUPS.map(async (group) => {
    const encoded = group.symbols.map((s) => encodeURIComponent(s)).join(',');
    const url = `https://feeds.finance.yahoo.com/rss/2.0/headline?s=${encoded}&region=US&lang=en-US`;
    const xml = await fetchWithRetry(url, `RSS ${group.name}`);
    return parseRssItems(xml, group.fallbackTag);
  });

  const googleTasks = GOOGLE_NEWS_QUERIES.map(async (feed) => {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(feed.query)}&hl=en-US&gl=US&ceid=US:en`;
    const xml = await fetchWithRetry(url, `Google News ${feed.name}`);
    const parsed = parseRssItems(xml, feed.fallbackTag).sort(
      (a, b) => b.pubTs - a.pubTs
    );
    return feed.maxItems ? parsed.slice(0, feed.maxItems) : parsed;
  });

  const results = await Promise.allSettled([...yahooTasks, ...googleTasks]);

  // Deduplicate across groups by guid and canonical link/title
  const byId = new Map();
  const byLink = new Set();
  const errors = [];

  for (const r of results) {
    if (r.status === 'rejected') {
      errors.push(r.reason?.message || String(r.reason));
      continue;
    }
    for (const item of r.value) {
      if (byId.has(item.id) || byLink.has(item.link)) continue;
      byId.set(item.id, item);
      byLink.add(item.link);
    }
  }

  const items = Array.from(byId.values()).sort((a, b) => b.pubTs - a.pubTs);
  return { items, errors };
}
