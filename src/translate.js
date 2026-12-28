const BATCH_SEP = '\n|||\n';

async function translateWithGemini(items, apiKey, preferredModel, options = {}) {
  const titlesOnly = Boolean(options.titlesOnly);
  const payload = items.map((item, idx) =>
    titlesOnly
      ? { i: idx, title: item.title }
      : { i: idx, title: item.title, summary: item.description || '' }
  );

  const prompt = [
    'Ты финансовый редактор Telegram-канала про фондовый рынок США и технологии.',
    titlesOnly
      ? 'Переведи каждый заголовок в ОДНУ короткую, ёмкую строку на естественном деловом русском языке (до ~95 символов, без воды и без точек в конце).'
      : 'Переведи и кратко адаптируй каждую новость на естественный, деловой русский язык.',
    'Используй правильную биржевую терминологию (stock = акции/бумаги, а не запас; robotaxi = роботакси; earnings = отчётность и т.д.).',
    'Не выдумывай факты. Сохраняй тикеры и названия компаний понятными.',
    titlesOnly
      ? 'Верни СТРОГО JSON-массив объектов вида [{"i":0,"titleRu":"..."}] без markdown-обёрток.'
      : 'Верни СТРОГО JSON-массив объектов вида [{"i":0,"titleRu":"...","descRu":"..."}] без markdown-обёрток.',
    'Данные:',
    JSON.stringify(payload),
  ].join('\n');

  const models = preferredModel
    ? [preferredModel]
    : ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];

  let lastError = null;
  for (const model of models) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
        signal: AbortSignal.timeout(25000),
      }
    );

    if (!res.ok) {
      lastError = new Error(`Gemini (${model}) HTTP ${res.status}`);
      continue;
    }

    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const textPart = parts.find((p) => typeof p?.text === 'string' && p.text.trim());
    const text = (textPart?.text || '[]').trim();
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed) || parsed.length !== items.length) {
      lastError = new Error(`Gemini (${model}) returned unexpected JSON shape`);
      continue;
    }
    return items.map((item, idx) => {
      const row = parsed.find((x) => x.i === idx) || parsed[idx];
      return {
        ...item,
        titleRu: String(row?.titleRu || item.title).trim(),
        descriptionRu: titlesOnly ? '' : String(row?.descRu || '').trim(),
      };
    });
  }

  throw lastError || new Error('Gemini translation failed');
}

async function translateWithOpenAI(items, apiKey) {
  const payload = items.map((item, idx) => ({
    i: idx,
    title: item.title,
    summary: item.description || '',
  }));

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'Ты финансовый редактор Telegram-канала. Переводи новости фондового рынка США на деловой русский язык без выдумки фактов. Верни JSON {"items":[{"i":0,"titleRu":"...","descRu":"..."}]}.',
        },
        { role: 'user', content: JSON.stringify(payload) },
      ],
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    throw new Error(`OpenAI HTTP ${res.status}`);
  }
  const data = await res.json();
  const raw = data?.choices?.[0]?.message?.content || '{}';
  const parsed = JSON.parse(raw).items;
  if (!Array.isArray(parsed) || parsed.length !== items.length) {
    throw new Error('OpenAI returned unexpected JSON shape');
  }
  return items.map((item, idx) => {
    const row = parsed.find((x) => x.i === idx) || parsed[idx];
    return {
      ...item,
      titleRu: String(row?.titleRu || item.title).trim(),
      descriptionRu: String(row?.descRu || '').trim(),
    };
  });
}

async function googleTranslateSingle(text) {
  if (!text) return '';
  const url =
    'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ru&dt=t&q=' +
    encodeURIComponent(text);
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    throw new Error(`Google Translate HTTP ${res.status}`);
  }
  const data = await res.json();
  if (!Array.isArray(data?.[0])) {
    throw new Error('Google Translate returned unexpected format');
  }
  return data[0].map((part) => part?.[0] || '').join('').trim();
}

async function translateWithGoogleFree(items) {
  // Batch only non-empty segments into 1 subrequest to avoid empty delimiter collapse
  const segments = [];
  const slots = [];
  for (let i = 0; i < items.length; i++) {
    const titleIdx = segments.length;
    segments.push(items[i].title);
    let descIdx = -1;
    if (items[i].description) {
      descIdx = segments.length;
      segments.push(items[i].description);
    }
    slots.push({ titleIdx, descIdx });
  }

  const joined = segments.join(BATCH_SEP);
  const translatedJoined = await googleTranslateSingle(joined);
  const parts = translatedJoined.split(/\s*\|\|\|\s*/);

  if (parts.length === segments.length) {
    return items.map((item, idx) => ({
      ...item,
      titleRu: (parts[slots[idx].titleIdx] || item.title).trim(),
      descriptionRu:
        slots[idx].descIdx >= 0 ? (parts[slots[idx].descIdx] || '').trim() : '',
    }));
  }

  // Fallback: translate items individually if separator count differed
  const out = [];
  for (const item of items) {
    const titleRu = await googleTranslateSingle(item.title);
    const descriptionRu = item.description
      ? await googleTranslateSingle(item.description)
      : '';
    out.push({ ...item, titleRu, descriptionRu });
  }
  return out;
}

export async function translateItems(items, env = {}, options = {}) {
  if (items.length === 0) return [];

  if (env.GEMINI_API_KEY) {
    try {
      const translated = await translateWithGemini(
        items,
        env.GEMINI_API_KEY,
        env.GEMINI_MODEL,
        options
      );
      console.log(
        `Translated ${items.length} item(s) via Gemini (${env.GEMINI_MODEL || 'gemini-3.5-flash-lite'})`
      );
      return translated;
    } catch (err) {
      console.error('Gemini translation failed, falling back:', err.message);
    }
  }

  if (env.OPENAI_API_KEY) {
    try {
      const translated = await translateWithOpenAI(items, env.OPENAI_API_KEY);
      console.log(`Translated ${items.length} item(s) via OpenAI (gpt-4o-mini)`);
      return translated;
    } catch (err) {
      console.error('OpenAI translation failed, falling back:', err.message);
    }
  }

  console.log(`Translated ${items.length} item(s) via Google Translate (free fallback)`);
  const googleInput = options.titlesOnly
    ? items.map((item) => ({ ...item, description: '' }))
    : items;
  return translateWithGoogleFree(googleInput);
}
