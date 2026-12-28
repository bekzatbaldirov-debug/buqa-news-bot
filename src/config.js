export const FEED_GROUPS = [
  {
    name: 'indices',
    fallbackTag: '#Индексы',
    symbols: ['^GSPC', '^NDX', '^RUT'],
  },
  {
    name: 'mag7',
    fallbackTag: '#Mag7',
    symbols: ['AAPL', 'MSFT', 'NVDA', 'GOOGL', 'AMZN', 'META', 'TSLA'],
  },
  {
    name: 'semis',
    fallbackTag: '#Чипы',
    symbols: ['AVGO', 'MRVL', 'ARM', 'MU', 'SKHY', 'AMD', 'INTC'],
  },
  {
    name: 'semis_storage',
    fallbackTag: '#Чипы',
    symbols: ['TSM', 'SNDK', 'SNPS', 'ANET', 'NBIS', 'OKLO', 'CORZ'],
  },
  {
    name: 'ai_cloud',
    fallbackTag: '#Tech',
    symbols: ['ANT', 'SPCX', 'SNOW', 'NOW', 'ORCL', 'DDOG', 'PLTR'],
  },
  {
    name: 'saas_dev',
    fallbackTag: '#Tech',
    symbols: ['INTU', 'TEAM', 'MDB', 'MNDY', 'FDS', 'DUOL', 'RBLX'],
  },
  {
    name: 'apps',
    fallbackTag: '#Tech',
    symbols: ['APP', 'CRM', 'NFLX', 'UBER', 'U', 'RDDT', 'PINS'],
  },
  {
    name: 'cyber',
    fallbackTag: '#Кибербезопасность',
    symbols: ['PANW', 'CRWD', 'FTNT', 'NET', 'RBRK', 'OKTA'],
  },
  {
    name: 'banks_fintech',
    fallbackTag: '#Финансы',
    symbols: ['JPM', 'BAC', 'GS', 'C', 'MS', 'V', 'MA'],
  },
  {
    name: 'brokers_crypto',
    fallbackTag: '#Финтех',
    symbols: ['IBKR', 'HOOD', 'COIN', 'CRCL', 'MSTR', 'XYZ', 'AFRM'],
  },
  {
    name: 'retail_ecom',
    fallbackTag: '#Ритейл',
    symbols: ['WMT', 'TGT', 'COST', 'SHOP', 'ETSY', 'CHWY', 'SE'],
  },
  {
    name: 'consumer_food',
    fallbackTag: '#Потребительский',
    symbols: ['MCD', 'SBUX', 'CMG', 'KO', 'PEP', 'CELH', 'NKE'],
  },
  {
    name: 'lifestyle_auto',
    fallbackTag: '#Потребительский',
    symbols: ['LULU', 'EL', 'DIS', 'ROKU', 'TTWO', 'RACE', 'CVNA'],
  },
  {
    name: 'health_global',
    fallbackTag: '#Фарма',
    symbols: ['LLY', 'NVO', 'MRK', 'MRNA', 'HIMS', 'RIVN'],
  },
  {
    name: 'china_eu',
    fallbackTag: '#Глобальные',
    symbols: ['BABA', 'BIDU', 'PDD', 'SAP'],
  },
  {
    name: 'semis_equipment',
    fallbackTag: '#Чипы',
    symbols: ['AMAT', 'LRCX'],
  },
];

// Google News RSS supplements for private/delisted names with 0 items on Yahoo Finance RSS.
export const GOOGLE_NEWS_QUERIES = [
  {
    name: 'qts',
    fallbackTag: '#QTS',
    query: '"QTS Data Centers" OR "QTS Realty" when:2d',
    maxItems: 5,
  },
  {
    name: 'openai',
    fallbackTag: '#OPENAI',
    query: 'OpenAI when:1d',
    maxItems: 10,
  },
];

// Each entry maps a clean hashtag to case-insensitive name patterns and strict ticker patterns.
// Keeping ambiguous short tickers (C, U, V, MA, MS, EL, SE, KO, NOW, APP, NET, ANT, GS, ARM, TEAM, COST, TGT, RACE, COIN, SHOP, XYZ) strict avoids false tags.
export const TAG_RULES = [
  // Indices
  { tag: '#SP500', names: [/s&p\s*500/i, /\bsp500\b/i, /\bspx\b/i, /\^gspc/i, /\$spy\b/i] },
  { tag: '#NDX', names: [/nasdaq[\s-]*100/i, /\bndx\b/i, /\^ndx/i, /\$qqq\b/i, /\bnasdaq\b/i] },
  { tag: '#RUT', names: [/russell\s*2000/i, /\brut\b/i, /\^rut/i, /\$iwm\b/i] },

  // Mag 7
  { tag: '#AAPL', names: [/\bapple\b/i, /\$aapl\b/i, /\(aapl\)/i, /nasdaq:\s*aapl/i] },
  { tag: '#MSFT', names: [/\bmicrosoft\b/i, /\$msft\b/i, /\(msft\)/i, /nasdaq:\s*msft/i] },
  { tag: '#NVDA', names: [/\bnvidia\b/i, /\bjensen\s+huang\b/i, /\$nvda\b/i, /\(nvda\)/i, /nasdaq:\s*nvda/i] },
  { tag: '#GOOGL', names: [/\balphabet\b/i, /\bgoogle\b/i, /\$googl?\b/i, /\(googl?\)/i, /nasdaq:\s*googl?/i] },
  { tag: '#AMZN', names: [/\bamazon\b/i, /\baws\b/i, /\$amzn\b/i, /\(amzn\)/i, /nasdaq:\s*amzn/i] },
  { tag: '#META', names: [/\bmeta\s+platforms\b/i, /\bfacebook\b/i, /\binstagram\b/i, /\bmark\s+zuckerberg\b/i, /\$meta\b/i, /\(meta\)/i, /nasdaq:\s*meta/i] },
  { tag: '#TSLA', names: [/\btesla\b/i, /\$tsla\b/i, /\(tsla\)/i, /nasdaq:\s*tsla/i] },

  // Semiconductors, Storage, Networking, Data Centers, Energy
  { tag: '#AVGO', names: [/\bbroadcom\b/i, /\$avgo\b/i, /\(avgo\)/i, /nasdaq:\s*avgo/i] },
  { tag: '#MRVL', names: [/\bmarvell\b/i, /\$mrvl\b/i, /\(mrvl\)/i, /nasdaq:\s*mrvl/i] },
  { tag: '#ARM', names: [/\barm\s+holdings\b/i, /\barm(?:'s|’s)?\s+(?:ceo|chip|stock|shares|revenue|cpu)/i, /\$arm\b/i, /\(arm\)/i, /nasdaq:\s*arm/i] },
  { tag: '#MU', names: [/\bmicron\b/i, /\$mu\b/i, /\(mu\)/i, /nasdaq:\s*mu/i] },
  { tag: '#SKHY', names: [/\bsk\s*hynix\b/i, /\bskhy\b/i, /\$skhy\b/i] },
  { tag: '#AMD', names: [/\bamd\b/, /\badvanced\s+micro\s+devices\b/i, /\blisa\s+su\b/i, /\$amd\b/i] },
  { tag: '#INTC', names: [/\bintel\b/i, /\$intc\b/i, /\(intc\)/i, /nasdaq:\s*intc/i] },
  { tag: '#TSM', names: [/\btsmc\b/i, /\btaiwan\s+semi(?:conductor)?\b/i, /\$tsm\b/i, /\(tsm\)/i, /nyse:\s*tsm/i] },
  { tag: '#AMAT', names: [/\bapplied\s+materials\b/i, /\bamat\b/i, /\$amat\b/i] },
  { tag: '#LRCX', names: [/\blam\s+research\b/i, /\blrcx\b/i, /\$lrcx\b/i] },
  { tag: '#SNDK', names: [/\bsandisk\b/i, /\bsndk\b/i, /\$sndk\b/i] },
  { tag: '#SNPS', names: [/\bsynopsys\b/i, /\bsnps\b/i, /\$snps\b/i] },
  { tag: '#ANET', names: [/\barista(?:\s+networks)?\b/i, /\banet\b/i, /\$anet\b/i] },
  { tag: '#NBIS', names: [/\bnebius\b/i, /\bnbis\b/i, /\$nbis\b/i] },
  { tag: '#OKLO', names: [/\boklo\b/i, /\$oklo\b/i] },
  { tag: '#CORZ', names: [/\bcore\s+scientific\b/i, /\bcorz\b/i, /\$corz\b/i] },
  { tag: '#QTS', names: [/\bqts\s+realty\b/i, /\bqts\s+data\s+centers?\b/i, /\bqts\s+issuer\b/i, /\$qts\b/i] },

  // AI, Space, Cloud, SaaS, Data
  { tag: '#OPENAI', names: [/\bopenai\b/i, /\bchatgpt\b/i, /\bsam\s+altman\b/i, /\bgpt-?\d/i] },
  { tag: '#ANT', names: [/\banthropic\b/i, /\bclaude\b/i, /\$ant\b/i, /\(ant\)/i, /nasdaq:\s*ant/i] },
  { tag: '#SPCX', names: [/\bspacex\b/i, /\bstarlink\b/i, /\bspace\s+exploration\s+technologies\b/i, /\bspcx\b/i, /\$spcx\b/i] },
  { tag: '#SNOW', names: [/\bsnowflake\b/i, /\$snow\b/i, /\(snow\)/i, /nyse:\s*snow/i] },
  { tag: '#NOW', names: [/\bservicenow\b/i, /\$now\b/i, /\(now\)/i, /nyse:\s*now/i] },
  { tag: '#ORCL', names: [/\boracle\b/i, /\$orcl\b/i, /\(orcl\)/i, /nyse:\s*orcl/i] },
  { tag: '#DDOG', names: [/\bdatadog\b/i, /\$ddog\b/i, /\(ddog\)/i, /nasdaq:\s*ddog/i] },
  { tag: '#PLTR', names: [/\bpalantir\b/i, /\balex\s+karp\b/i, /\$pltr\b/i, /\(pltr\)/i, /nasdaq:\s*pltr/i] },
  { tag: '#INTU', names: [/\bintuit\b/i, /\bturbotax\b/i, /\bquickbooks\b/i, /\$intu\b/i, /\(intu\)/i, /nasdaq:\s*intu/i] },
  { tag: '#TEAM', names: [/\batlassian\b/i, /\bjira\b/i, /\$team\b/i, /\(team\)/i, /nasdaq:\s*team/i] },
  { tag: '#MDB', names: [/\bmongodb\b/i, /\bmdb\b/i, /\$mdb\b/i] },
  { tag: '#MNDY', names: [/\bmonday\.com\b/i, /\bmndy\b/i, /\$mndy\b/i] },
  { tag: '#FDS', names: [/\bfactset\b/i, /\bfds\b/i, /\$fds\b/i] },
  { tag: '#DUOL', names: [/\bduolingo\b/i, /\bduol\b/i, /\$duol\b/i] },
  { tag: '#RBLX', names: [/\broblox\b/i, /\brblx\b/i, /\$rblx\b/i] },

  // Apps, Social, Media, Gaming
  { tag: '#APP', names: [/\bapplovin\b/i, /\$app\b/i, /\(app\)/i, /nasdaq:\s*app/i] },
  { tag: '#CRM', names: [/\bsalesforce\b/i, /\$crm\b/i, /\(crm\)/i, /nyse:\s*crm/i] },
  { tag: '#NFLX', names: [/\bnetflix\b/i, /\$nflx\b/i, /\(nflx\)/i, /nasdaq:\s*nflx/i] },
  { tag: '#UBER', names: [/\buber\b/i, /\$uber\b/i, /\(uber\)/i, /nyse:\s*uber/i] },
  { tag: '#U', names: [/\bunity\s+software\b/i, /\bunity\s+(?:stock|shares|engine|ceo|earnings)\b/i, /\$u\b/i, /nyse:\s*u\b/i] },
  { tag: '#RDDT', names: [/\breddit\b/i, /\$rddt\b/i, /\(rddt\)/i, /nyse:\s*rddt/i] },
  { tag: '#PINS', names: [/\bpinterest\b/i, /\bpins\b/i, /\$pins\b/i] },
  { tag: '#DIS', names: [/\bdisney\b/i, /\$dis\b/i, /\(dis\)/i, /nyse:\s*dis/i] },
  { tag: '#ROKU', names: [/\broku\b/i, /\$roku\b/i] },
  { tag: '#TTWO', names: [/\btake[\s-]*two\b/i, /\brockstar\s+games\b/i, /\bgta\s*6\b/i, /\bttwo\b/i, /\$ttwo\b/i] },

  // Cybersecurity
  { tag: '#PANW', names: [/\bpalo\s+alto\s+networks\b/i, /\bpalo\s+alto\b/i, /\$panw\b/i, /\(panw\)/i, /nasdaq:\s*panw/i] },
  { tag: '#CRWD', names: [/\bcrowdstrike\b/i, /\$crwd\b/i, /\(crwd\)/i, /nasdaq:\s*crwd/i] },
  { tag: '#FTNT', names: [/\bfortinet\b/i, /\$ftnt\b/i, /\(ftnt\)/i, /nasdaq:\s*ftnt/i] },
  { tag: '#NET', names: [/\bcloudflare\b/i, /\$net\b/i, /\(net\)/i, /nyse:\s*net/i] },
  { tag: '#RBRK', names: [/\brubrik\b/i, /\$rbrk\b/i, /\(rbrk\)/i, /nyse:\s*rbrk/i] },
  { tag: '#OKTA', names: [/\bokta\b/i, /\$okta\b/i] },

  // Banks, Payments, Brokers, Crypto
  { tag: '#JPM', names: [/\bjpmorgan\b/i, /\bjp\s+morgan\b/i, /\bjamie\s+dimon\b/i, /\$jpm\b/i, /\(jpm\)/i, /nyse:\s*jpm/i] },
  { tag: '#BAC', names: [/\bbank\s+of\s+america\b/i, /\bbofa\b/i, /\$bac\b/i, /\(bac\)/i, /nyse:\s*bac/i] },
  { tag: '#GS', names: [/\bgoldman\s+sachs\b/i, /\bgoldman\b/i, /\$gs\b/i, /\(gs\)/i, /nyse:\s*gs/i] },
  { tag: '#C', names: [/\bcitigroup\b/i, /\bcitibank\b/i, /\bciti\b/i, /\$c\b/i, /nyse:\s*c\b/i] },
  { tag: '#MS', names: [/\bmorgan\s+stanley\b/i, /\$ms\b/i, /\(ms\)/i, /nyse:\s*ms/i] },
  { tag: '#V', names: [/\bvisa\b/i, /\$v\b/i, /\(v\)/i, /nyse:\s*v\b/i] },
  { tag: '#MA', names: [/\bmastercard\b/i, /\$ma\b/i, /\(ma\)/i, /nyse:\s*ma\b/i] },
  { tag: '#IBKR', names: [/\binteractive\s+brokers\b/i, /\bibkr\b/i, /\$ibkr\b/i] },
  { tag: '#HOOD', names: [/\brobinhood\b/i, /\$hood\b/i, /\(hood\)/i, /nasdaq:\s*hood/i] },
  { tag: '#COIN', names: [/\bcoinbase\b/i, /\$coin\b/i, /\(coin\)/i, /nasdaq:\s*coin/i] },
  { tag: '#CRCL', names: [/\bcircle\s+internet\b/i, /\bcircle(?:'s|’s)?\b/i, /\busdc\b/i, /\bcrcl\b/i, /\$crcl\b/i] },
  { tag: '#MSTR', names: [/\bmicrostrategy\b/i, /\bstrategy\s+inc\b/i, /\bmichael\s+saylor\b/i, /\bmstr\b/i, /\$mstr\b/i] },
  { tag: '#XYZ', names: [/\bblock,?\s+inc\b/i, /\bblock(?:'s|’s)\s+(?:stock|shares|square|cash\s*app|earnings|ceo)\b/i, /\bcash\s+app\b/i, /\bxyz(?:'s|’s)?\s+square\b/i, /\$xyz\b/i, /\$sq\b/i, /nyse:\s*xyz/i, /\(xyz\)/i] },
  { tag: '#AFRM', names: [/\baffirm\b/i, /\bafrm\b/i, /\$afrm\b/i] },

  // Retail & E-commerce
  { tag: '#WMT', names: [/\bwalmart\b/i, /\$wmt\b/i, /\(wmt\)/i, /nyse:\s*wmt/i] },
  { tag: '#TGT', names: [/\btarget\s+(?:corp|stock|shares|stores|earnings|sales|ceo)\b/i, /\btarget(?:'s|’s)\b/i, /\$tgt\b/i, /\(tgt\)/i, /nyse:\s*tgt/i] },
  { tag: '#COST', names: [/\bcostco\b/i, /\$cost\b/i, /\(cost\)/i, /nasdaq:\s*cost/i] },
  { tag: '#SHOP', names: [/\bshopify\b/i, /\$shop\b/i, /\(shop\)/i, /nyse:\s*shop/i, /nasdaq:\s*shop/i] },
  { tag: '#ETSY', names: [/\betsy\b/i, /\$etsy\b/i] },
  { tag: '#CHWY', names: [/\bchewy\b/i, /\$chwy\b/i] },
  { tag: '#SE', names: [/\bsea\s+limited\b/i, /\bsea\s+ltd\b/i, /\bshopee\b/i, /\bgarena\b/i, /\$se\b/i, /\(se\)/i, /nyse:\s*se\b/i] },

  // Consumer, Food, Apparel, Auto
  { tag: '#MCD', names: [/\bmcdonald'?s\b/i, /\bmcdonald\b/i, /\$mcd\b/i, /\(mcd\)/i, /nyse:\s*mcd/i] },
  { tag: '#SBUX', names: [/\bstarbucks\b/i, /\bsbux\b/i, /\$sbux\b/i] },
  { tag: '#CMG', names: [/\bchipotle\b/i, /\bcmg\b/i, /\$cmg\b/i] },
  { tag: '#KO', names: [/\bcoca[\s-]*cola\b/i, /\bcoke\b/i, /\$ko\b/i, /\(ko\)/i, /nyse:\s*ko\b/i] },
  { tag: '#PEP', names: [/\bpepsico\b/i, /\bpepsi\b/i, /\$pep\b/i, /\(pep\)/i, /nasdaq:\s*pep/i] },
  { tag: '#CELH', names: [/\bcelsius\s+holdings\b/i, /\bcelsius\s+(?:stock|shares|drink|energy)\b/i, /\bcelh\b/i, /\$celh\b/i] },
  { tag: '#NKE', names: [/\bnike\b/i, /\$nke\b/i, /\(nke\)/i, /nyse:\s*nke/i] },
  { tag: '#LULU', names: [/\blululemon\b/i, /\blulu\b/i, /\$lulu\b/i] },
  { tag: '#EL', names: [/\best[eé]e\s+lauder\b/i, /\$el\b/i, /\(el\)/i, /nyse:\s*el\b/i] },
  { tag: '#RACE', names: [/\bferrari\b/i, /\$race\b/i, /\(race\)/i, /nyse:\s*race/i] },
  { tag: '#CVNA', names: [/\bcarvana\b/i, /\bcvna\b/i, /\$cvna\b/i] },
  { tag: '#RIVN', names: [/\brivian\b/i, /\brivn\b/i, /\$rivn\b/i] },

  // Pharma & Health
  { tag: '#LLY', names: [/\beli\s+lilly\b/i, /\blilly\b/i, /\blly\b/i, /\$lly\b/i] },
  { tag: '#NVO', names: [/\bnovo\s+nordisk\b/i, /\bozempic\b/i, /\bwegovy\b/i, /\bnvo\b/i, /\$nvo\b/i] },
  { tag: '#MRK', names: [/\bmerck\b/i, /\bmrk\b/i, /\$mrk\b/i] },
  { tag: '#MRNA', names: [/\bmoderna\b/i, /\bmrna\b/i, /\$mrna\b/i] },
  { tag: '#HIMS', names: [/\bhims\s*(?:&|and)\s*hers\b/i, /\bhims\b/i, /\$hims\b/i] },

  // China & Europe
  { tag: '#BABA', names: [/\balibaba\b/i, /\$baba\b/i, /\(baba\)/i, /nyse:\s*baba/i] },
  { tag: '#BIDU', names: [/\bbaidu\b/i, /\$bidu\b/i, /\(bidu\)/i, /nasdaq:\s*bidu/i] },
  { tag: '#PDD', names: [/\bpinduoduo\b/i, /\bpdd\s+holdings\b/i, /\btemu\b/i, /\bpdd\b/i, /\$pdd\b/i] },
  { tag: '#SAP', names: [/\bsap\s+se\b/i, /\bsap\b/, /\$sap\b/i, /\(sap\)/i, /nyse:\s*sap/i] },
];

export const DEFAULT_CONFIG = {
  channelId: '@buqa_news',
  mode: 'digest', // 'digest' | 'single'
  digestIntervalMinutes: 240, // 4 hours = 6 digests/day
  digestMaxItems: 12,
  digestMaxPerTicker: 2,
  digestLookbackMinutes: 300, // 5h window covers slight scheduling jitter
  maxPostsPerRun: 5,
  initialSeedCount: 3,
  maxAgeMinutes: 180,
  seenLimit: 1000,
  strictTickerFilter: true,
  weeklyIntervalDays: 7,
  displayTimezone: 'Europe/Moscow',
  displayTzLabel: 'МСК',
};
