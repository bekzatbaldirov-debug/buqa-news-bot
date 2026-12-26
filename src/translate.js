const BATCH_SEP = '\n|||\n';

async function translateWithGemini(items, apiKey) {
  const payload = items.map((item, idx) => ({
    i: idx,
    title: item.title,
    summary: item.description || '',
  }));

  const prompt = [
    'Ты финансовый редактор Telegram-канала про фондовый рынок США и технологии.',
    'Переведи и кратко адаптируй каждую новость на естественный, деловой русский язык.',
    'Не выдумывай факты. Сохраняй тикеры и названия компаний понятными.',
    'Верни СТРОГО JSON-массив объектов вида [{"i":0,"titleRu":"...","descRu":"..."}] без markdown-обёрток.',
    'Данные:',
    JSON.stringify(payload),
  ].join('\n');

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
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
      signal: AbortSignal.timeout(15000),
    }
  );

  if (!res.ok) {
    throw new Error(`Gemini HTTP ${res.status}`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
  const parsed = JSON.parse(text);
  if (!Array.isArray(parsed) || parsed.length !== items.length) {
    throw new Error('Gemini returned unexpected JSON shape');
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

export async function translateItems(items, env = {}) {
  if (items.length === 0) return [];

  if (env.GEMINI_API_KEY) {
    try {
      return await translateWithGemini(items, env.GEMINI_API_KEY);
    } catch (err) {
      console.error('Gemini translation failed, falling back:', err.message);
    }
  }

  if (env.OPENAI_API_KEY) {
    try {
      return await translateWithOpenAI(items, env.OPENAI_API_KEY);
    } catch (err) {
      console.error('OpenAI translation failed, falling back:', err.message);
    }
  }

  return translateWithGoogleFree(items);
}
