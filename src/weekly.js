import { WEEKLY_BASKETS } from './baskets.js';
import { escapeHtml } from './telegram.js';

const USER_AGENT =
  'Mozilla/5.0 (compatible; BuqaNewsBot/1.0; +https://t.me/buqa_news)';

function formatPct(val) {
  if (!Number.isFinite(val)) return 'н/д';
  const sign = val >= 0 ? '+' : '';
  return `${sign}${val.toFixed(2)}%`;
}

function formatDateRu(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '';
  const [y, m, d] = isoDate.split('-');
  return `${d}.${m}.${y}`;
}

async function fetchTickerHistory(symbol, startDateIso) {
  const startMs = Date.parse(`${startDateIso}T00:00:00Z`);
  // Start 10 days earlier so weekends/holidays never miss a baseline close
  const period1 = Math.floor((startMs - 10 * 24 * 60 * 60 * 1000) / 1000);
  const period2 = Math.floor(Date.now() / 1000) + 86400;
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    symbol
  )}?period1=${period1}&period2=${period2}&interval=1d`;

  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    throw new Error(`${symbol}: HTTP ${res.status}`);
  }
  const data = await res.json();
  const result = data?.chart?.result?.[0];
  if (!result) {
    throw new Error(`${symbol}: empty chart data`);
  }

  const timestamps = result.timestamp || [];
  const closes = result.indicators?.quote?.[0]?.close || [];
  const points = [];
  for (let i = 0; i < timestamps.length; i++) {
    const close = closes[i];
    if (Number.isFinite(close) && close > 0) {
      points.push({ ts: timestamps[i] * 1000, close });
    }
  }
  if (points.length === 0) {
    throw new Error(`${symbol}: no valid closes`);
  }

  // First trading close on or after startDate (fallback to closest prior close)
  let basePoint = points.find((p) => p.ts >= startMs);
  if (!basePoint) basePoint = points[points.length - 1];

  const latestClose =
    Number.isFinite(result.meta?.regularMarketPrice) &&
    result.meta.regularMarketPrice > 0
      ? result.meta.regularMarketPrice
      : points[points.length - 1].close;

  // Close from ~7 days ago for weekly return
  const weekAgoTarget = Date.now() - 7 * 24 * 60 * 60 * 1000;
  let weekPoint = points[0];
  for (const p of points) {
    if (p.ts <= weekAgoTarget) {
      weekPoint = p;
    } else {
      break;
    }
  }

  const totalReturnPct = (latestClose / basePoint.close - 1) * 100;
  const weekReturnPct = (latestClose / weekPoint.close - 1) * 100;

  return {
    symbol,
    startClose: basePoint.close,
    currentPrice: latestClose,
    weekReturnPct,
    totalReturnPct,
  };
}

export async function buildWeeklyBasketReport(baskets = WEEKLY_BASKETS) {
  const active = baskets.filter(
    (b) => b && Array.isArray(b.tickers) && b.tickers.length > 0
  );
  if (active.length === 0) {
    return { activeCount: 0, results: [], html: null, errors: [] };
  }

  const errors = [];
  const results = [];

  for (const basket of active) {
    const uniqueTickers = Array.from(
      new Set(basket.tickers.map((t) => String(t).trim().toUpperCase()).filter(Boolean))
    );
    const settled = await Promise.allSettled(
      uniqueTickers.map((sym) => fetchTickerHistory(sym, basket.startDate))
    );

    const rows = [];
    for (const r of settled) {
      if (r.status === 'fulfilled') {
        rows.push(r.value);
      } else {
        errors.push(`${basket.name}: ${r.reason?.message || r.reason}`);
      }
    }

    if (rows.length === 0) {
      results.push({ name: basket.name, startDate: basket.startDate, rows: [], avgTotal: NaN, avgWeek: NaN });
      continue;
    }

    const avgTotal =
      rows.reduce((sum, r) => sum + r.totalReturnPct, 0) / rows.length;
    const avgWeek =
      rows.reduce((sum, r) => sum + r.weekReturnPct, 0) / rows.length;
    const sorted = rows.slice().sort((a, b) => b.totalReturnPct - a.totalReturnPct);

    results.push({
      name: basket.name,
      startDate: basket.startDate,
      rows: sorted,
      count: rows.length,
      totalConfigured: uniqueTickers.length,
      avgTotal,
      avgWeek,
      leader: sorted[0],
      laggard: sorted[sorted.length - 1],
    });
  }

  const today = new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Moscow',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date());

  const sections = [
    `📈 <b>Еженедельный трекер портфелей (Equal-Weighted)</b>`,
    `<i>Отчёт на ${escapeHtml(today)}</i>`,
    '',
  ];

  for (const [idx, b] of results.entries()) {
    const startLabel = escapeHtml(formatDateRu(b.startDate));
    sections.push(`<b>${idx + 1}. ${escapeHtml(b.name)}</b> (с ${startLabel})`);
    if (b.rows.length === 0) {
      sections.push(`⚠️ Не удалось загрузить котировки`);
      sections.push('');
      continue;
    }
    sections.push(
      `С даты старта: <b>${formatPct(b.avgTotal)}</b>  |  За 7 дней: <b>${formatPct(b.avgWeek)}</b>`
    );
    sections.push(
      `Лидер: #${escapeHtml(b.leader.symbol)} (${formatPct(b.leader.totalReturnPct)}) • Аутсайдер: #${escapeHtml(b.laggard.symbol)} (${formatPct(b.laggard.totalReturnPct)})`
    );
    if (b.count < b.totalConfigured) {
      sections.push(`<i>Учтено ${b.count} из ${b.totalConfigured} тикеров</i>`);
    }
    sections.push('');
  }

  return {
    activeCount: active.length,
    results,
    errors,
    html: sections.join('\n').trim(),
  };
}
