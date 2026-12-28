import { DEFAULT_CONFIG } from './config.js';

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatTimestamp(
  ts,
  timezone = DEFAULT_CONFIG.displayTimezone,
  tzLabel = DEFAULT_CONFIG.displayTzLabel
) {
  try {
    const fmt = new Intl.DateTimeFormat('ru-RU', {
      timeZone: timezone,
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    return `${fmt.format(new Date(ts))} ${tzLabel}`;
  } catch {
    return new Date(ts).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  }
}

export function formatTelegramPost(item, config = DEFAULT_CONFIG) {
  const tagsLine = item.tags.map((t) => escapeHtml(t)).join(' ');
  const title = escapeHtml(item.titleRu || item.title);
  const desc = item.descriptionRu ? escapeHtml(item.descriptionRu) : '';
  const source = escapeHtml(item.source || 'Источник');
  const safeUrl = escapeHtml(item.link);
  const timeStr = formatTimestamp(
    item.pubTs,
    config.displayTimezone,
    config.displayTzLabel
  );

  const lines = [tagsLine, '', `<b>${title}</b>`];
  if (desc) {
    lines.push('', desc);
  }
  lines.push('', `🕒 ${timeStr} • <a href="${safeUrl}">${source}</a>`);
  return lines.join('\n');
}

export function formatTelegramDigest(items, config = DEFAULT_CONFIG, now = Date.now()) {
  const timeStr = formatTimestamp(now, config.displayTimezone, config.displayTzLabel);
  const hours = Math.max(1, Math.round((config.digestIntervalMinutes || 240) / 60));

  const header = [
    `📊 <b>Дайджест новостей • ${escapeHtml(timeStr)}</b>`,
    `<i>Главное за последние ${hours} ч. (${items.length})</i>`,
    '',
    '',
  ].join('\n');

  const uniqueTags = [];
  const seenTag = new Set();
  for (const item of items) {
    for (const tag of item.tags || []) {
      if (!seenTag.has(tag)) {
        seenTag.add(tag);
        uniqueTags.push(tag);
      }
    }
  }
  const footer =
    uniqueTags.length > 0
      ? `\n<b>В фокусе:</b> ${uniqueTags.slice(0, 16).map((t) => escapeHtml(t)).join(' ')}`
      : '';

  // Keep total message safely inside Telegram's 4096-character HTML limit
  const maxLen = 3950;
  const bullets = [];
  let currentLen = header.length + footer.length + 1;

  for (const item of items) {
    const tags = (item.tags || []).slice(0, 2).map((t) => escapeHtml(t)).join(' ');
    const title = escapeHtml(item.titleRu || item.title);
    const source = escapeHtml(item.source || 'Источник');
    const url = escapeHtml(item.link);
    const line = `• <b>${tags}</b> — <a href="${url}">${title}</a> <i>(${source})</i>`;
    if (currentLen + line.length + 1 > maxLen) break;
    bullets.push(line);
    currentLen += line.length + 1;
  }

  return `${header}${bullets.join('\n')}\n${footer}`.trim();
}

export async function sendTelegramMessage(
  token,
  chatId,
  htmlText,
  { disableWebPagePreview = false } = {}
) {
  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: htmlText,
          parse_mode: 'HTML',
          disable_web_page_preview: disableWebPagePreview,
        }),
        signal: AbortSignal.timeout(12000),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.ok) {
        throw new Error(
          `Telegram API error (${res.status}): ${body.description || 'unknown error'}`
        );
      }
      return body.result;
    } catch (err) {
      lastErr = err;
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 800));
      }
    }
  }
  throw lastErr;
}
