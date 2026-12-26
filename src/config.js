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
    name: 'ai_cloud',
    fallbackTag: '#Tech',
    symbols: ['ANT', 'SPCX', 'SNOW', 'NOW', 'ORCL', 'DDOG', 'PLTR'],
  },
  {
    name: 'apps',
    fallbackTag: '#Tech',
    symbols: ['APP', 'CRM', 'NFLX', 'UBER', 'U', 'RDDT'],
  },
  {
    name: 'cyber',
    fallbackTag: '#Кибербезопасность',
    symbols: ['PANW', 'CRWD', 'FTNT', 'NET', 'RBRK'],
  },
  {
    name: 'banks_global',
    fallbackTag: '#Финансы',
    symbols: ['JPM', 'BAC', 'GS', 'C', 'BABA', 'BIDU', 'SAP'],
  },
];

// Each entry maps a clean hashtag to case-insensitive name patterns and strict ticker patterns.
// Keeping ambiguous short tickers (C, U, NOW, APP, NET, ANT, GS, ARM) strict avoids false tags.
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

  // Semiconductors & Hardware
  { tag: '#AVGO', names: [/\bbroadcom\b/i, /\$avgo\b/i, /\(avgo\)/i, /nasdaq:\s*avgo/i] },
  { tag: '#MRVL', names: [/\bmarvell\b/i, /\$mrvl\b/i, /\(mrvl\)/i, /nasdaq:\s*mrvl/i] },
  { tag: '#ARM', names: [/\barm\s+holdings\b/i, /\barm(?:'s|’s)?\s+(?:ceo|chip|stock|shares|revenue|cpu)/i, /\$arm\b/i, /\(arm\)/i, /nasdaq:\s*arm/i] },
  { tag: '#MU', names: [/\bmicron\b/i, /\$mu\b/i, /\(mu\)/i, /nasdaq:\s*mu/i] },
  { tag: '#SKHY', names: [/\bsk\s*hynix\b/i, /\bskhy\b/i, /\$skhy\b/i] },
  { tag: '#AMD', names: [/\bamd\b/, /\badvanced\s+micro\s+devices\b/i, /\blisa\s+su\b/i, /\$amd\b/i] },
  { tag: '#INTC', names: [/\bintel\b/i, /\$intc\b/i, /\(intc\)/i, /nasdaq:\s*intc/i] },

  // AI, Space, Cloud, Data
  { tag: '#ANT', names: [/\banthropic\b/i, /\bclaude\b/i, /\$ant\b/i, /\(ant\)/i, /nasdaq:\s*ant/i] },
  { tag: '#SPCX', names: [/\bspacex\b/i, /\bstarlink\b/i, /\bspace\s+exploration\s+technologies\b/i, /\bspcx\b/i, /\$spcx\b/i] },
  { tag: '#SNOW', names: [/\bsnowflake\b/i, /\$snow\b/i, /\(snow\)/i, /nyse:\s*snow/i] },
  { tag: '#NOW', names: [/\bservicenow\b/i, /\$now\b/i, /\(now\)/i, /nyse:\s*now/i] },
  { tag: '#ORCL', names: [/\boracle\b/i, /\$orcl\b/i, /\(orcl\)/i, /nyse:\s*orcl/i] },
  { tag: '#DDOG', names: [/\bdatadog\b/i, /\$ddog\b/i, /\(ddog\)/i, /nasdaq:\s*ddog/i] },
  { tag: '#PLTR', names: [/\bpalantir\b/i, /\balex\s+karp\b/i, /\$pltr\b/i, /\(pltr\)/i, /nasdaq:\s*pltr/i] },

  // Apps & Platforms
  { tag: '#APP', names: [/\bapplovin\b/i, /\$app\b/i, /\(app\)/i, /nasdaq:\s*app/i] },
  { tag: '#CRM', names: [/\bsalesforce\b/i, /\$crm\b/i, /\(crm\)/i, /nyse:\s*crm/i] },
  { tag: '#NFLX', names: [/\bnetflix\b/i, /\$nflx\b/i, /\(nflx\)/i, /nasdaq:\s*nflx/i] },
  { tag: '#UBER', names: [/\buber\b/i, /\$uber\b/i, /\(uber\)/i, /nyse:\s*uber/i] },
  { tag: '#U', names: [/\bunity\s+software\b/i, /\bunity\s+(?:stock|shares|engine|ceo|earnings)\b/i, /\$u\b/i, /nyse:\s*u\b/i] },
  { tag: '#RDDT', names: [/\breddit\b/i, /\$rddt\b/i, /\(rddt\)/i, /nyse:\s*rddt/i] },

  // Cybersecurity
  { tag: '#PANW', names: [/\bpalo\s+alto\s+networks\b/i, /\bpalo\s+alto\b/i, /\$panw\b/i, /\(panw\)/i, /nasdaq:\s*panw/i] },
  { tag: '#CRWD', names: [/\bcrowdstrike\b/i, /\$crwd\b/i, /\(crwd\)/i, /nasdaq:\s*crwd/i] },
  { tag: '#FTNT', names: [/\bfortinet\b/i, /\$ftnt\b/i, /\(ftnt\)/i, /nasdaq:\s*ftnt/i] },
  { tag: '#NET', names: [/\bcloudflare\b/i, /\$net\b/i, /\(net\)/i, /nyse:\s*net/i] },
  { tag: '#RBRK', names: [/\brubrik\b/i, /\$rbrk\b/i, /\(rbrk\)/i, /nyse:\s*rbrk/i] },

  // Banks, China, Europe
  { tag: '#JPM', names: [/\bjpmorgan\b/i, /\bjp\s+morgan\b/i, /\bjamie\s+dimon\b/i, /\$jpm\b/i, /\(jpm\)/i, /nyse:\s*jpm/i] },
  { tag: '#BAC', names: [/\bbank\s+of\s+america\b/i, /\bbofa\b/i, /\$bac\b/i, /\(bac\)/i, /nyse:\s*bac/i] },
  { tag: '#GS', names: [/\bgoldman\s+sachs\b/i, /\bgoldman\b/i, /\$gs\b/i, /\(gs\)/i, /nyse:\s*gs/i] },
  { tag: '#C', names: [/\bcitigroup\b/i, /\bcitibank\b/i, /\bciti\b/i, /\$c\b/i, /nyse:\s*c\b/i] },
  { tag: '#BABA', names: [/\balibaba\b/i, /\$baba\b/i, /\(baba\)/i, /nyse:\s*baba/i] },
  { tag: '#BIDU', names: [/\bbaidu\b/i, /\$bidu\b/i, /\(bidu\)/i, /nasdaq:\s*bidu/i] },
  { tag: '#SAP', names: [/\bsap\s+se\b/i, /\bsap\b/, /\$sap\b/i, /\(sap\)/i, /nyse:\s*sap/i] },
];

export const DEFAULT_CONFIG = {
  channelId: '@buqa_news',
  maxPostsPerRun: 5,
  initialSeedCount: 3,
  maxAgeMinutes: 180,
  seenLimit: 500,
  strictTickerFilter: true,
  displayTimezone: 'Europe/Moscow',
  displayTzLabel: 'МСК',
};
