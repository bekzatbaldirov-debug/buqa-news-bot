# BUQA News Bot (`@buqa_news`)

Автономный Telegram-бот 24/7: каждые **10 минут** собирает свежие новости по твоим индексам и тикерам из Yahoo Finance RSS, переводит их на **русский язык**, проставляет хэштеги и публикует в `@buqa_news` без дубликатов.

## Отслеживаемые активы (97 шт.)

- **Индексы:** S&P 500 (`^GSPC`), Nasdaq 100 (`^NDX`), Russell 2000 (`^RUT`)
- **Mag 7:** `AAPL`, `MSFT`, `NVDA`, `GOOGL`, `AMZN`, `META`, `TSLA`
- **Полупроводники, память, сети, дата-центры:** `AVGO`, `MRVL`, `ARM`, `MU`, `SKHY`, `AMD`, `INTC`, `TSM`, `SNDK`, `SNPS`, `ANET`, `NBIS` (Nebius), `OKLO`, `CORZ`, `QTS` *(через Google News RSS)*
- **AI, космос, облако, SaaS, данные:** `ANT` (Anthropic), `SPCX` (SpaceX), `SNOW`, `NOW`, `ORCL`, `DDOG`, `PLTR`, `INTU`, `TEAM`, `MDB`, `MNDY` (Monday.com), `FDS`, `DUOL`, `RBLX`
- **Приложения, медиа, игры:** `APP`, `CRM`, `NFLX`, `UBER`, `U` (Unity), `RDDT`, `PINS`, `DIS`, `ROKU`, `TTWO`
- **Кибербезопасность:** `PANW`, `CRWD`, `FTNT`, `NET`, `RBRK`, `OKTA`
- **Банки, платежи, брокеры, крипто:** `JPM`, `BAC`, `GS`, `C`, `MS`, `V`, `MA`, `IBKR`, `HOOD`, `COIN`, `CRCL`, `MSTR`, `XYZ` (Block, бывш. `SQ`), `AFRM`
- **Ритейл и e-commerce:** `WMT`, `TGT`, `COST`, `SHOP`, `ETSY`, `CHWY`, `SE`
- **Потребительский сектор и авто:** `MCD`, `SBUX`, `CMG`, `KO`, `PEP`, `CELH`, `NKE`, `LULU`, `EL`, `RACE`, `CVNA`, `RIVN`
- **Фарма и здоровье:** `LLY`, `NVO`, `MRK`, `MRNA`, `HIMS`
- **Китай и Европа:** `BABA`, `BIDU`, `PDD`, `SAP`

Список легко менять в файле [`src/config.js`](src/config.js).

## Подготовка бота в Telegram (1 раз)

1. Открой `@BotFather` в Telegram → `/newbot` → скопируй **токен бота**.
2. Добавь созданного бота **администратором** в канал `@buqa_news` с правом **Публикация сообщений**.

---

## Вариант 1 (рекомендую): Cloudflare Workers 24/7 — бесплатно и точно каждые 10 минут

1. Авторизуйся и создай KV-хранилище (для защиты от дублей):
   ```bash
   npx wrangler login
   npx wrangler kv namespace create NEWS_KV
   ```
2. Скопируй полученный `id` в `wrangler.toml` вместо `REPLACE_WITH_YOUR_KV_NAMESPACE_ID`.
3. Добавь секрет токена и задеплой:
   ```bash
   npx wrangler secret put TELEGRAM_BOT_TOKEN
   npx wrangler deploy
   ```
   *(Необязательно)* Для более качественного AI-пересказа вместо бесплатного перевода Google добавь один из ключей:
   ```bash
   npx wrangler secret put GEMINI_API_KEY
   # или
   npx wrangler secret put OPENAI_API_KEY
   ```

Готово — Cloudflare сам запускает бот ровно каждые 10 минут (`*/10 * * * *`) 24/7.
Полезные адреса после деплоя:
- `/health` — проверка статуса и конфига
- `/preview` — посмотреть свежие новости на русском без отправки
- `/trigger` — запустить проверку прямо сейчас (можно защитить через `npx wrangler secret put TRIGGER_SECRET`)

---

## Вариант 2: GitHub Actions (без Cloudflare)

1. Загрузи папку `buqa-news-bot` в свой репозиторий GitHub.
2. В настройках репозитория → **Settings → Secrets and variables → Actions** добавь секрет `TELEGRAM_BOT_TOKEN` (и по желанию `GEMINI_API_KEY` или `OPENAI_API_KEY`).
3. Workflow `.github/workflows/news-bot.yml` начнёт запускаться каждые 10 минут и сохранять список уже отправленных новостей в `state/seen.json`.

---

## Локальная проверка (без публикации)

```bash
npm run preview
```
