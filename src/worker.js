import { runNewsCycle } from './core.js';

const SEEN_KEY = 'seen_articles_v1';

async function loadSeen(env) {
  if (!env.NEWS_KV) return [];
  const raw = await env.NEWS_KV.get(SEEN_KEY, { type: 'json' });
  return Array.isArray(raw) ? raw : [];
}

async function saveSeen(env, list) {
  if (!env.NEWS_KV) return;
  await env.NEWS_KV.put(SEEN_KEY, JSON.stringify(list));
}

function jsonResponse(obj, status = 200) {
  return new Response(JSON.stringify(obj, null, 2), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function isAuthorized(request, env) {
  if (!env.TRIGGER_SECRET) return true;
  const auth = request.headers.get('Authorization') || '';
  const url = new URL(request.url);
  const queryToken = url.searchParams.get('secret') || '';
  return auth === `Bearer ${env.TRIGGER_SECRET}` || queryToken === env.TRIGGER_SECRET;
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(
      runNewsCycle({
        env,
        loadSeen: () => loadSeen(env),
        saveSeen: (list) => saveSeen(env, list),
        dryRun: false,
      })
        .then((summary) => {
          console.log('Scheduled run complete:', JSON.stringify(summary));
        })
        .catch((err) => {
          console.error('Scheduled run failed:', err);
        })
    );
  },

  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/' || url.pathname === '/health') {
      return jsonResponse({
        status: 'ok',
        channel: env.TELEGRAM_CHANNEL_ID || '@buqa_news',
        schedule: '*/10 * * * * (every 10 minutes, 24/7)',
        kvConfigured: Boolean(env.NEWS_KV),
        botTokenConfigured: Boolean(env.TELEGRAM_BOT_TOKEN),
        translator: env.GEMINI_API_KEY
          ? 'gemini'
          : env.OPENAI_API_KEY
          ? 'openai'
          : 'google-free',
      });
    }

    if (url.pathname === '/preview') {
      try {
        const result = await runNewsCycle({
          env,
          loadSeen: async () => [],
          saveSeen: async () => {},
          dryRun: true,
        });
        return jsonResponse(result);
      } catch (err) {
        return jsonResponse({ error: err.message }, 500);
      }
    }

    if (url.pathname === '/trigger') {
      if (!isAuthorized(request, env)) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }
      try {
        const result = await runNewsCycle({
          env,
          loadSeen: () => loadSeen(env),
          saveSeen: (list) => saveSeen(env, list),
          dryRun: false,
        });
        return jsonResponse(result);
      } catch (err) {
        return jsonResponse({ error: err.message }, 500);
      }
    }

    return jsonResponse({ error: 'Not found' }, 404);
  },
};
