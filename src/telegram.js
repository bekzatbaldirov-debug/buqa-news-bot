import { DEFAULT_CONFIG } from './config.js';

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatTimestamp(ts, timezone = DEFAULT_CONFIG.displayTimezone, tzLabel = DEFAULT_CONFIG.displayTzLabel) {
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

export async function sendTelegramMessage(token, chatId, htmlText) {
  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: htmlText,
      parse_mode: 'HTML',
      disable_web_page_preview: false,
    }),
    signal: AbortSignal.timeout(10000),
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.ok) {
    throw new Error(
      `Telegram API error (${res.status}): ${body.description || 'unknown error'}`
    );
  }
  return body.result;
}
