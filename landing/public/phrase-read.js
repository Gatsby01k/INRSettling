// Reading a corridor brief from what a person says or types, in English: what the business is,
// where it is and who is on the other side, which way the money goes and in what, what it is
// for, about how much, how it would connect and when it would start. Every reading is marked
// where it was said, so the page can show the words it understood. What was not said keeps a
// starting value and is marked as assumed, for the person to confirm with a tap. Nothing leaves
// the browser: the reading is a few lists of words and the order they come in.
import { HOME_MONEY, SAY, UNSTATED, blocked } from './phrase-model.js';

// The text with curly quotes, dashes and odd spaces made plain, letter for letter, so whatever
// is found in one is at the same place in the other.
export const plain = text => String(text).replace(/[’‘ʼ]/g, "'").replace(/[“”]/g, '"').replace(/[–—−]/g, '-').replace(/[   ]/g, ' ');
const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// A phrase as a pattern: a space or a hyphen between its words is either, and it stands as
// whole words wherever it begins or ends with a letter.
const phrase = words => `${/^\w/.test(words) ? '\\b' : ''}${escape(plain(words)).replace(/[\s-]+/g, '[\\s-]+')}${/\w$/.test(words) ? '(?!\\w)' : ''}`;
const anyOf = (list, flags = 'gi') => new RegExp([...list].sort((a, b) => b.length - a.length).map(phrase).join('|'), flags);
const pattern = source => new RegExp(source, 'gi');

// Where a business or its other side can be, by the names a person might use: the country, its
// people, its cities and its short forms. Short forms that are also words are read only in
// capitals, so "us" is never the United States.
const WHERE = {
  India: ['india', 'indian', 'bharat', 'mumbai', 'bombay', 'delhi', 'new delhi', 'ncr', 'bangalore', 'bengaluru', 'hyderabad', 'chennai', 'madras', 'pune', 'kolkata', 'calcutta', 'gurgaon', 'gurugram', 'noida', 'ahmedabad', 'gift city', 'jaipur', 'kochi', 'cochin', 'chandigarh', 'indore', 'surat',
    'navi mumbai', 'thane', 'faridabad', 'ghaziabad', 'coimbatore', 'tiruppur', 'tirupur', 'madurai', 'ludhiana', 'vadodara',
    'baroda', 'rajkot', 'nagpur', 'nashik', 'lucknow', 'kanpur', 'visakhapatnam', 'vizag', 'vijayawada', 'bhubaneswar', 'mysuru',
    'mysore', 'mangaluru', 'mangalore', 'thiruvananthapuram', 'trivandrum', 'panipat', 'moradabad', 'jodhpur', 'bhopal', 'patna',
    'guwahati', 'goa', 'gujarat', 'maharashtra', 'karnataka', 'kerala', 'tamil nadu', 'telangana', 'andhra pradesh', 'haryana',
    'rajasthan', 'uttar pradesh', 'west bengal', 'odisha'],
  'United States': ['united states', 'united states of america', 'u.s.', 'u.s.a.', 'america', 'american', 'the states', 'new york', 'nyc', 'san francisco', 'silicon valley', 'california', 'texas', 'delaware', 'seattle', 'boston', 'chicago', 'los angeles', 'miami', 'austin', '=US', '=USA'],
  'United Kingdom': ['united kingdom', 'u.k.', 'uk', 'great britain', 'britain', 'british', 'england', 'scotland', 'wales', 'london', 'manchester', 'edinburgh'],
  'United Arab Emirates': ['united arab emirates', 'uae', 'u.a.e.', 'emirates', 'emirati', 'dubai', 'abu dhabi', 'sharjah', 'difc', 'adgm', 'dmcc', 'ajman'],
  Singapore: ['singapore', 'singaporean'],
  Germany: ['germany', 'german', 'berlin', 'munich', 'frankfurt', 'hamburg', 'cologne', 'stuttgart', 'dusseldorf', 'düsseldorf'],
  Netherlands: ['netherlands', 'holland', 'dutch', 'amsterdam', 'rotterdam', 'the hague', 'eindhoven'],
  'Hong Kong': ['hong kong', 'hongkong', 'hk'],
  Canada: ['canada', 'canadian', 'toronto', 'vancouver', 'montreal', 'ottawa', 'calgary'],
  Australia: ['australia', 'australian', 'sydney', 'melbourne', 'brisbane', 'perth'],
  Switzerland: ['switzerland', 'swiss', 'zurich', 'zürich', 'zug', 'geneva', 'basel', 'lausanne'],
  'Saudi Arabia': ['saudi arabia', 'saudi', 'ksa', 'riyadh', 'jeddah', 'dammam'],
  Japan: ['japan', 'japanese', 'tokyo', 'osaka'],
  France: ['france', 'french', 'paris', 'lyon'], Ireland: ['ireland', 'irish', 'dublin'], Spain: ['spain', 'spanish', 'madrid', 'barcelona'],
  Italy: ['italy', 'italian', 'milan', 'rome'], Portugal: ['portugal', 'portuguese', 'lisbon', 'porto'], Belgium: ['belgium', 'belgian', 'brussels', 'antwerp'],
  Austria: ['austria', 'austrian', 'vienna'], Sweden: ['sweden', 'swedish', 'stockholm'], Norway: ['norway', 'norwegian', 'oslo'],
  Denmark: ['denmark', 'danish', 'copenhagen'], Finland: ['finland', 'finnish', 'helsinki'], Poland: ['poland', 'warsaw', 'krakow', '=Polish'],
  Estonia: ['estonia', 'estonian', 'tallinn'], Lithuania: ['lithuania', 'lithuanian', 'vilnius'], Cyprus: ['cyprus', 'cypriot', 'limassol', 'nicosia'],
  Malta: ['malta', 'maltese'], Luxembourg: ['luxembourg'], Europe: ['europe', 'european', 'eu', 'eurozone'],
  Israel: ['israel', 'israeli', 'tel aviv'], Turkey: ['türkiye', 'turkiye', 'istanbul', 'ankara', '=Turkey', '=Turkish'],
  Qatar: ['qatar', 'qatari', 'doha'], Bahrain: ['bahrain', 'bahraini', 'manama'], Kuwait: ['kuwait', 'kuwaiti'], Oman: ['oman', 'omani', 'muscat'],
  Egypt: ['egypt', 'egyptian', 'cairo'], Nigeria: ['nigeria', 'nigerian', 'lagos', 'abuja'], Kenya: ['kenya', 'kenyan', 'nairobi'],
  'South Africa': ['south africa', 'south african', 'johannesburg', 'joburg', 'cape town'], Mauritius: ['mauritius', 'mauritian', 'port louis'],
  'Sri Lanka': ['sri lanka', 'sri lankan', 'colombo'], Bangladesh: ['bangladesh', 'bangladeshi', 'dhaka'], Nepal: ['nepal', 'nepali', 'nepalese', 'kathmandu'],
  China: ['china', 'chinese', 'shanghai', 'beijing', 'shenzhen', 'guangzhou'], 'South Korea': ['south korea', 'korea', 'korean', 'seoul'],
  Taiwan: ['taiwan', 'taiwanese', 'taipei'], Indonesia: ['indonesia', 'indonesian', 'jakarta'], Malaysia: ['malaysia', 'malaysian', 'kuala lumpur'],
  Thailand: ['thailand', 'thai', 'bangkok'], Philippines: ['philippines', 'filipino', 'manila'], Vietnam: ['vietnam', 'viet nam', 'vietnamese', 'hanoi', 'ho chi minh'],
  Brazil: ['brazil', 'brazilian', 'sao paulo', 'são paulo'], Mexico: ['mexico', 'mexican'], 'New Zealand': ['new zealand', 'auckland', 'wellington'],
};
const PLACE_PATTERNS = Object.entries(WHERE).flatMap(([name, names]) => {
  const loose = names.filter(alias => !alias.startsWith('=')), exact = names.filter(alias => alias.startsWith('=')).map(alias => alias.slice(1));
  return [[name, anyOf(loose)], ...exact.length ? [[name, anyOf(exact, 'g')]] : []];
});
export const KNOWN_PLACES = Object.keys(WHERE);

// Money, as people name it. Where two names overlap the longer is read: "Singapore dollars"
// over "dollars", "USDT" over "USD".
const MONEY = {
  SGD: ['sgd', 'singapore dollar', 'singapore dollars', 's$'],
  USD: ['usd', 'us dollar', 'us dollars', 'u.s. dollars', 'dollar', 'dollars', 'bucks', 'us$', 'greenbacks'],
  EUR: ['eur', 'euro', 'euros', '€'], GBP: ['gbp', 'pound', 'pounds', 'pounds sterling', 'sterling', '£', 'quid'],
  AED: ['aed', 'dirham', 'dirhams'], USDT: ['usdt', 'tether', 'stablecoin', 'stablecoins'], USDC: ['usdc'],
  INR: ['inr', 'rupee', 'rupees', 'indian rupees', '₹'],
  other: ['another currency', 'other currencies', 'cad', 'aud', 'jpy', 'chf', 'hkd', 'sar', 'qar', 'cny', 'rmb', 'yuan', 'yen', 'franc', 'francs',
    'riyal', 'riyals', 'ringgit', 'baht', 'naira', 'shillings', 'canadian dollars', 'australian dollars', 'hong kong dollars', 'new zealand dollars', 'a$', 'c$', 'hk$', 'nz$'],
};
const MONEY_PATTERNS = Object.entries(MONEY).map(([code, names]) => [code, anyOf(names)]);
const MONEY_EXACT = Object.entries(MONEY).map(([code, names]) => [code, new RegExp(`^(?:${names.map(phrase).join('|')})$`, 'i')]);
const MONEY_WORDS = Object.values(MONEY).flat().filter(name => !name.includes('$') && name.length > 1).sort((a, b) => b.length - a.length).map(phrase).join('|');
// The rough worth of each in US dollars, only to place an amount in a band of monthly volume.
// It is never shown, and it is no rate.
const WORTH = { USD: 1, USDT: 1, USDC: 1, EUR: 1.1, GBP: 1.25, AED: 0.27, SGD: 0.75, INR: 0.012 };
// Forty million yen is not forty million dollars: the brief calls these one "other currency",
// and an amount in them is still weighed as what it is.
const OTHER_WORTH = [[/yen|jpy/i, 0.0065], [/yuan|cny|rmb/i, 0.14], [/cad|c\$|canadian/i, 0.73], [/aud|a\$|australian/i, 0.66], [/nz\$|new zealand/i, 0.6], [/hkd|hk\$|hong kong/i, 0.13],
  [/chf|franc/i, 1.15], [/sar|qar|riyal/i, 0.27], [/ringgit/i, 0.22], [/baht/i, 0.029], [/naira/i, 0.0007], [/shilling/i, 0.0077]];
const worth = (code, word = '') => WORTH[code] ?? OTHER_WORTH.find(([re]) => re.test(word))?.[1] ?? 1;

// An amount: a sign or code, a number in figures or words, a scale, a currency and how often.
// A scale of one letter must touch its number, so "B2B" is never two billion.
const SIGN = String.raw`(?:\b(?:us\$|s\$|a\$|c\$|hk\$|nz\$|rs\.?|inr|usd|eur|gbp|aed|sgd|usdt|usdc|dhs?)|\$|€|£|₹)`;
const FIGURE = String.raw`\d{1,3}(?:,\d{2,3})+(?:\.\d+)?|\d+(?:\.\d+)?`;
const SPOKEN = ['half a', 'a few', 'a couple of', 'several', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'fifteen', 'twenty', 'twenty five', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety', 'an', 'a'].sort((a, b) => b.length - a.length).join('|').replace(/ /g, '[\\s-]');
const WORD_SCALE = 'thousand|grand|millions|million|mio|billion|lakhs|lakh|lacs|lac|crores|crore';
const scale = name => String.raw`(?:\s?(?<${name}>${WORD_SCALE})|(?<${name}Short>mn|mm|bn|cr|k|m|b))(?![a-z])`;
const OFTEN = String.raw`(?:(?:\s*(?:a|an|per|\/|every|each)\s*(?<often>month|mo|year|yr|annum|week|wk|day|quarter)|\s+(?<oftenWord>monthly|annually|yearly|weekly|daily|quarterly|p\.?m\.?|p\.?a\.?))(?![a-z]))`;
const AFTER = String.raw`(?:\s?(?<after>${MONEY_WORDS}))`;
const AMOUNT = pattern(String.raw`(?:(?<sign>${SIGN})\s?)?(?<figure>${FIGURE})(?:${scale('scale')})?${AFTER}?${OFTEN}?`);
const SAID_AMOUNT = pattern(String.raw`(?:(?<sign>${SIGN})\s?)?\b(?<spoken>${SPOKEN})\s+(?<hundred>hundred\s+)?(?<scale>${WORD_SCALE})(?![a-z])${AFTER}?${OFTEN}?`);
const RANGE = pattern(String.raw`(?:(?<sign>${SIGN})\s?)?(?<low>${FIGURE})(?:${scale('lowScale')})?\s?(?:-|to)\s?(?:(?<sign2>${SIGN})\s?)?(?<figure>${FIGURE})${scale('scale')}${AFTER}?${OFTEN}?`);
const SCALES = { k: 1e3, thousand: 1e3, grand: 1e3, m: 1e6, mn: 1e6, mm: 1e6, mil: 1e6, mio: 1e6, million: 1e6, millions: 1e6, b: 1e9, bn: 1e9, billion: 1e9,
  lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, cr: 1e7, crore: 1e7, crores: 1e7 };
const NUMBERS = { 'half a': 0.5, 'a few': 3, 'a couple of': 2, several: 5, a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fifteen: 15, twenty: 20, 'twenty five': 25, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  'a hundred': 100, 'one hundred': 100, 'two hundred': 200, 'three hundred': 300, 'four hundred': 400, 'five hundred': 500 };
const PER_MONTH = { month: 1, mo: 1, monthly: 1, pm: 1, year: 1 / 12, yr: 1 / 12, annum: 1 / 12, annually: 1 / 12, yearly: 1 / 12, pa: 1 / 12,
  week: 4.33, wk: 4.33, weekly: 4.33, day: 21.7, daily: 21.7, quarter: 1 / 3, quarterly: 1 / 3 };
// A number followed by these counts things or time, not money.
const COUNTED = /^\s*(?:days?|weeks?|months?|years?|hours?|%|percent|people|employees|developers|engineers|sellers|clients|customers|users|merchants|transactions|payments|invoices|countries|markets|staff|members|times|x\b)/i;
const SIGN_CODE = sign => {
  const s = sign.toLowerCase().replace(/\s/g, '');
  if (s === '$' || s === 'us$' || s === 'usd') return 'USD';
  if (s === 's$' || s === 'sgd') return 'SGD';
  if (['a$', 'c$', 'hk$', 'nz$'].includes(s)) return 'other';
  return { '€': 'EUR', eur: 'EUR', '£': 'GBP', gbp: 'GBP', '₹': 'INR', 'rs.': 'INR', rs: 'INR', inr: 'INR', aed: 'AED', dh: 'AED', dhs: 'AED', usdt: 'USDT', usdc: 'USDC' }[s];
};
const wordCode = word => MONEY_EXACT.find(([, re]) => re.test(plain(word).trim()))?.[0];

// What a word or phrase says about one field of the brief, and how surely. The brief's own words
// for each choice are read most surely of all, so a sentence written by the page reads back as
// it was written.
const RULES = [];
const rule = (field, value, weight, source) => RULES.push({ field, value, weight, re: typeof source === 'string' ? pattern(source) : source });
for (const field of ['industry', 'audience', 'use', 'integration', 'timeline'])
  for (const [value, words] of Object.entries(SAY[field])) if (!(field === 'industry' && value === 'other')) rule(field, value, 10, anyOf([words]));
rule('direction', 'both', 10, anyOf([SAY.direction.both]));
rule('direction', 'undecided', 10, anyOf([SAY.direction.undecided]));

rule('industry', 'software-services', 2, String.raw`\b(?:saas|software|apps?|tech(?:nology)? (?:company|firm|startup|business)|it (?:services|company|firm|outsourcing|consulting)|consult(?:ing|ancy|ants?)|(?:digital |design |dev(?:elopment)? |marketing |creative )?agenc(?:y|ies)|dev shop|professional services|services (?:company|firm|business)|bpo|kpo|edtech|ai (?:company|startup|lab))(?!\w)`);
rule('industry', 'software-services', 1, String.raw`\b(?:developers?|engineers?|programmers?|coders?|designers?)(?!\w)`);
rule('industry', 'marketplace', 3, String.raw`\b(?:marketplaces?|gig (?:platform|economy|workers)|creator (?:platform|economy)|two[\s-]sided|aggregators?)(?!\w)`);
rule('industry', 'marketplace', 1, String.raw`\bplatforms?(?!\w)`);
rule('industry', 'commerce', 3, String.raw`\b(?:e[\s-]?commerce|online (?:store|shop|retail|business)|d2c|dtc|direct[\s-]to[\s-]consumer|shopify|retail(?:ers?)?|web ?shop|subscriptions?|merchant of record)(?!\w)`);
rule('industry', 'digital-assets', 3, String.raw`\b(?:crypto(?:currenc(?:y|ies))?|web3|blockchain|defi|nfts?|vasps?|vdas?|digital assets?|virtual assets?|bitcoin|btc|ethereum|crypto exchange)(?!\w)`);
rule('industry', 'regulated-trading', 3, String.raw`\b(?:brokers?|brokerages?|forex|fx (?:broker|trading)|cfds?|prop(?:rietary)? trading|trading firm|hedge funds?|investment (?:firm|fund|manager)s?|asset manag(?:er|ers|ement)|wealth manag(?:er|ers|ement)|securities)(?!\w)`);
rule('industry', 'entertainment', 2, String.raw`\b(?:games?|gaming (?:studio|company)|game (?:studio|developer|publisher)s?|esports?|media (?:company|business)|streaming|music|films?|entertainment|animation|studios?)(?!\w)`);
rule('industry', 'logistics', 3, String.raw`\b(?:logistics|freight|shipping|forwarders?|forwarding|supply chain|cargo|trading (?:company|house)|trade business|commodit(?:y|ies)|textiles?|garments?|apparel|manufactur(?:er|ers|ing)|factor(?:y|ies)|wholesale(?:rs?)?|import[\s-]export|export[\s-]import|export (?:house|business|company|firm)|exporters?|importers? of|jewel(?:le)?ry|diamonds?|gems?|spices|seafood|pharma(?:ceuticals?)? (?:exporter|distributor|trader)s?|engineering goods)(?!\w)`);

rule('audience', 'payments', 4, String.raw`\b(?:payments? (?:service )?providers?|psps?|payment (?:gateway|company|institution|processor|aggregator|facilitator)s?|payfacs?|acquirers?|remittance (?:company|provider|business|firm|platform|app)|money transfer (?:operator|company|business|app)|mtos?|emis?|neobanks?)(?!\w)`);
rule('audience', 'payments', 1, String.raw`\bfintechs?(?!\w)`);
rule('audience', 'liquidity', 4, String.raw`\b(?:liquidity providers?|market[\s-]makers?|market[\s-]making)(?!\w)`);
rule('audience', 'otc', 4, String.raw`\b(?:otc(?: desk| trading| business)?|over[\s-]the[\s-]counter|trading desk)(?!\w)`);
rule('audience', 'distribution', 4, String.raw`\b(?:(?:technology|distribution|referral|channel|integration) partners?|resellers?|white[\s-]label|refer (?:our )?clients|introduce (?:our )?clients|integrators?|become a partner|partner with (?:you|inrsettle))(?!\w)`);

// What the payments are for. An activity INRSettle does not accept is read most surely, so it
// is never missed, unless it is said not to be.
rule('use', 'money-gaming', 6, String.raw`\b(?:bet|bets|betting|gambl(?:e|ing)|casinos?|wager(?:s|ing)?|poker|rummy|teen patti|satta|lotter(?:y|ies)|sportsbooks?|fantasy (?:sports|games|league|cricket)|real[\s-]money (?:games?|gaming)|rmg|money gaming|bookmak(?:er|ers|ing))(?!\w)`);
rule('use', 'third-party-accounts', 6, String.raw`\b(?:third[\s-]party (?:bank )?accounts?|someone else'?s (?:bank )?accounts?|other people'?s (?:bank )?accounts?|mule accounts?|money mules?|nominee accounts?|rent(?:ed|ing)? (?:bank )?accounts?|borrowed accounts?|proxy accounts?|unrelated (?:bank )?accounts?|personal accounts of)(?!\w)`);
// Someone else's account used to take the business's money in: wages paid into an employee's
// own account are payroll, and are not this.
rule('use', 'third-party-accounts', 6, String.raw`\b(?:(?:employees?|staff|friends?|relatives?|family members?|agents?)'?s?'? (?:personal |own )?(?:bank )?accounts?|accounts? of (?:our )?(?:employees|staff|friends|relatives|agents)) (?:to|for) (?:receive|collect|accept|route|hold|park)(?!\w)`);
rule('use', 'supplier-payments', 2, String.raw`\b(?:suppliers?|vendors?|invoices?|invoicing|bills|contractors?|developers?|engineers?|agenc(?:y|ies)|outsourc\w*|manufacturers?|goods|b2b|export (?:proceeds|earnings|receipts|invoices)|services from)(?!\w)`);
rule('use', 'merchant-settlement', 3, String.raw`\b(?:accept(?:ing)? (?:card |online |upi )?payments|collect(?:ing)? (?:card |online )?payments|collections?|checkout|pay[\s-]?ins?|card payments|upi|acquiring|merchant settlements?|settle (?:card|merchant|sales|customer) payments|customers? pay(?:ing)? (?:us|online|by card)|sales proceeds)(?!\w)`);
rule('use', 'platform-payouts', 2, String.raw`\b(?:pay[\s-]?outs?|paying out|disburs\w+|sellers?|creators?|drivers?|riders?|couriers?|gig workers|payroll|salar(?:y|ies)|wages|employees|staff|affiliates?|influencers?|commissions?|royalt(?:y|ies)|cashback|refunds)(?!\w)`);
rule('use', 'platform-payouts', 1, String.raw`\bfreelancers?(?!\w)`);
rule('use', 'treasury-liquidity', 3, String.raw`\b(?:treasury|liquidity|rebalanc\w+|inter[\s-]?company|intra[\s-]?group|(?:fund|funding|capitali[sz]e|top up) (?:our |the )?(?:indian |india )?(?:subsidiary|entity|office|branch|operations)|own (?:funds|money)|repatriat\w+|capital (?:injection|contribution|investment)|fdi|dividends?)(?!\w)`);
rule('use', 'otc-technology', 4, String.raw`\b(?:otc tech\w*|desk tech\w*|liquidity tech\w*|trading tech\w*|run (?:our )?(?:otc )?desk)(?!\w)`);

rule('integration', 'api', 3, String.raw`\b(?:apis?|webhooks?|integrat(?:e|ion|ing)|sdks?|programmatic(?:ally)?|plug (?:it )?into)(?!\w)`);
rule('integration', 'manual', 3, String.raw`\b(?:csv|files?|spreadsheets?|excel|bulk upload|batch(?:es)? files?|manual(?:ly)?|operators?|by hand|portal|dashboard)(?!\w)`);

rule('timeline', 'immediate', 3, String.raw`\b(?:asap|as soon as possible|right away|immediately|urgent(?:ly)?|this (?:week|month)|next (?:week|month)|within (?:a|one|two|three|four|2|3|4) weeks?|within (?:30|thirty) days|in (?:a|one|two|2) weeks?|(?:start|go live|launch|begin) (?:now|today|tomorrow|this week|this month|next month))(?!\w)`);
rule('timeline', 'quarter', 3, String.raw`\b(?:this quarter|next quarter|within (?:90|ninety|60|sixty) days|in (?:two|three|2|3|a couple of) months|within (?:two|three|2|3) months|q[1-4])(?!\w)`);
rule('timeline', 'later', 3, String.raw`\b(?:later this year|this year|in (?:4|5|6|four|five|six|a few|several) months|(?:second|2nd) half|h2|next year|end of (?:the )?year)(?!\w)`);
rule('timeline', 'evaluating', 3, String.raw`\b(?:exploring|just (?:looking|exploring|researching)|researching|no rush|evaluating|not sure when|eventually)(?!\w)`);

// Which way the money goes, as plainly as it can be said.
rule('direction', 'to-india', 6, String.raw`\b(?:in)?to india(?!\w)|\binbound(?!\w)|\binward(?!\w)`);
rule('direction', 'from-india', 6, String.raw`\b(?:out of|outside(?: of)?|leave|leaving) india(?!\w)|\bfrom india (?:to|into)(?!\w)|\boutbound(?!\w)|\boutward(?!\w)`);
rule('direction', 'from-india', 7, String.raw`\b(?:sell(?:s|ing)?|export(?:s|ing)?|ship(?:s|ping)?|supply(?:ing)?)\b[^.]{0,30}?\b(?:in)?to (?:india|indian)(?!\w)`);
rule('direction', 'both', 8, String.raw`\b(?:both (?:ways|directions)|in and out|inbound and outbound|two[\s-]way|bi[\s-]?directional|send and receive|pay and (?:get paid|receive)|receive and pay|in both directions)(?!\w)`);

// Words that move money towards the business, and words that move it away.
const FLOWS = [
  ['in', 4, String.raw`\b(?:clients?|customers?|buyers?|users|they|partners|importers|subscribers)\s+(?:\w+\s+){0,3}?(?:pay|pays|paying|send|sends|transfer|wire|remit)(?!\w)`],
  ['in', 3, String.raw`\b(?:(?:get|gets|getting|got|be|being) paid|receiv(?:e|es|ing|ed)|collect(?:s|ing|ed)?|accept(?:s|ing)?|earn(?:s|ing|ings)?|proceeds|incoming|inflows?|export(?:s|ing|er|ers)?|sell(?:s|ing)?|bill(?:s|ing)? (?:our |the )?(?:clients|customers)|invoic(?:e|es|ing) (?:our |the )?(?:clients|customers|buyers)|revenue|pay[\s-]?ins?)(?!\w)`],
  ['out', 2, String.raw`\b(?:pay(?:s|ing)?(?! (?:us|me)\b)|pay[\s-]?outs?|paying out|send(?:s|ing)?|transfer(?:s|ring)?|wire|remit(?:s|ting|tance|tances)?|disburs\w+|import(?:s|ing|er|ers)?|purchas\w+|buy(?:s|ing)?|outgoing|outflows?|fund(?:s|ing)? (?:our|the)|hir(?:e|es|ing)|payroll|salar(?:y|ies))(?!\w)`],
];

// The words around a place that say whose it is: the business's own, where the money goes,
// where it comes from, or only who the business works with.
const BUSINESS = String.raw`company|business|firm|startup|start-up|studio|agency|platform|marketplace|exchange|brand|merchant|shop|store|fintech|psp|provider|desk|broker|brokerage|exporter|importer|manufacturer|saas|retailer|publisher|consultancy|bank|lender|nbfc|operator|forwarder|trader|distributor|wholesaler|producer|llc|ltd|gmbh|inc|pte|fze|llp|group|headquarters|hq|office`;
// "We're a small freight forwarder in Mumbai": however the business describes itself, as long
// as it is not paying or being paid in the same breath.
const WE_ARE = String.raw`\bwe(?:'re| are)\s+(?:an?\s+)?(?:(?!(?:pay|send|transfer|receiv|collect|sell|buy|hir|work|mov|look|need|want|try)\w*\b)[\w&-]+,?\s+){0,5}?(?:(?:based|located|registered|incorporated)\s+)?(?:in|from|out of)\s+(?:the\s+)?$`;
const PAYEES = String.raw`suppliers?|vendors?|developers?|engineers?|programmers?|designers?|contractors?|freelancers?|sellers?|creators?|merchants?|staff|employees|workers?|drivers?|riders?|agents?|beneficiar(?:y|ies)|recipients?|payees?|manufacturers?|factor(?:y|ies)|agenc(?:y|ies)|team|teams|family|families`;
const PAYERS = String.raw`clients?|customers?|buyers?|users|subscribers?|importers?|distributors?|shoppers?|patients?|guests?`;
const NEUTRAL = String.raw`partners?|counterpart(?:y|ies)|subsidiar(?:y|ies)|entit(?:y|ies)|branch(?:es)?|operations|bank accounts?`;
const BEFORE = {
  home: new RegExp(String.raw`(?:\b(?:we|i)(?:'re|'m| are| am)?|\bour (?:company|business|firm|startup|office|headquarters|hq) (?:is|are)|\b(?:${BUSINESS}),?)\s+(?:(?:is|are)\s+)?(?:(?:based|located|headquartered|registered|incorporated|operating|set up)\s+)?(?:in|from|out of)\s+(?:the\s+)?$|\b(?:based|headquartered|registered|incorporated|located) in (?:the\s+)?$|${WE_ARE}`, 'i'),
  payee: new RegExp(String.raw`\b(?:${PAYEES})\s+(?:\w+\s+)?(?:in|across|based in|located in|at)\s+(?:the\s+)?$`, 'i'),
  payer: new RegExp(String.raw`\b(?:${PAYERS})\s+(?:\w+\s+)?(?:in|from|across|based in|located in)\s+(?:the\s+)?$`, 'i'),
  with: new RegExp(String.raw`\b(?:${NEUTRAL})\s+(?:\w+\s+)?(?:in|across)\s+(?:the\s+)?$`, 'i'),
};
// Goods sold to a place are paid for from there, so the business is the one paid; goods bought
// from a place are paid for there, so the business is the one paying.
const TRADED = {
  in: /\b(?:sell(?:s|ing)?|sold|export(?:s|ing|ed)?|ship(?:s|ping|ped)?|suppl(?:y|ies|ying)|deliver(?:s|ing)?|provid(?:e|es|ing)|licen[cs](?:e|es|ing))\b[^.]{0,40}?\bto\s+(?:the\s+)?$/i,
  out: /\b(?:buy(?:s|ing)?|bought|purchas(?:e|es|ing|ed)|import(?:s|ing|ed)?|sourc(?:e|es|ing|ed)|order(?:s|ing|ed)?)\b[^.]{0,40}?\bfrom\s+(?:the\s+)?$/i,
};
// A bare word before a place says less than a noun after it: "to UK clients" is who pays.
const BARE = {
  payee: /\b(?:to|into|towards)\s+(?:the\s+)?$/i,
  payer: /\bfrom\s+(?:the\s+)?$/i,
  with: /\b(?:with|across)\s+(?:the\s+)?$/i,
};
const AFTER_PLACE = {
  home: new RegExp(String.raw`^(?:[\s-]based\b|\s+(?:\w+\s+){0,2}?(?:${BUSINESS})\b)`, 'i'),
  payee: new RegExp(String.raw`^\s+(?:\w+\s+)?(?:${PAYEES})\b`, 'i'),
  payer: new RegExp(String.raw`^\s+(?:\w+\s+)?(?:${PAYERS})\b`, 'i'),
  with: new RegExp(String.raw`^\s+(?:\w+\s+)?(?:${NEUTRAL})\b`, 'i'),
};
// "From Dubai, we pay…": a place the business speaks from.
const SPEAKS_FROM = /^\s*,?\s*(?:we|i|our)\b/i;
// A company named as a relation of the business is the other side, not the business.
const RELATION = /\b(?:parent|holding|sister|group|affiliated?|client'?s?|customer'?s?|supplier'?s?|partner'?s?)\s+(?:company|companies|entity|entities|firm|office)\s+(?:in|based in|at)\s+(?:the\s+)?$/i;

// Words just before an activity that say it is not done.
const DENIED = /\b(?:no|non|not|never|without|zero|nothing to do with|isn't|is not|aren't|are not|don't|do not)[\s-]+(?:an?[\s-]+)?(?:\w+[\s-]+(?:or|and|nor)[\s-]+)?$/i;

const overlaps = (a, b) => a.start < b.end && b.start < a.end;
// Of readings that cover the same words, the surest is kept, then the longest.
function keep(found) {
  const kept = [];
  for (const one of [...found].sort((a, b) => b.weight - a.weight || (b.end - b.start) - (a.end - a.start) || a.start - b.start))
    if (!kept.some(other => overlaps(one, other))) kept.push(one);
  return kept.sort((a, b) => a.start - b.start);
}
const each = (re, text, make) => { re.lastIndex = 0; return [...text.matchAll(re)].map(make).filter(Boolean); };

function amounts(text, lower) {
  const found = [];
  // An amount said without its money is in the money the sentence names. The rupee is what
  // arrives, so it is taken for the amount's own only where it stands beside it.
  const named = MONEY_PATTERNS.filter(([code]) => code !== 'INR').flatMap(([code, re]) => each(re, text, m => ({ code, word: m[0], start: m.index }))).sort((a, b) => a.start - b.start)[0];
  const take = (m, weight) => {
    const { sign, sign2, figure, spoken, hundred, after, often, oftenWord } = m.groups;
    const unit = m.groups.scale ?? m.groups.scaleShort;
    const start = m.index, end = m.index + m[0].length;
    if (!sign && start > 0 && /[\w$€£₹.]/.test(text[start - 1])) return;
    let number = spoken ? NUMBERS[spoken.toLowerCase().replace(/[\s-]+/g, ' ')] * (hundred ? 100 : 1) : Number(figure.replace(/,/g, ''));
    if (!Number.isFinite(number)) return;
    number *= unit ? SCALES[unit.toLowerCase()] ?? 1 : 1;
    const code = ((sign || sign2) && SIGN_CODE(sign || sign2)) || (after && wordCode(after)) || (/^(?:lakhs?|lacs?|crores?|cr)$/i.test(unit ?? '') ? 'INR' : null);
    if (!code && !unit && (number < 1000 || (number >= 1900 && number <= 2100 && !figure.includes(',')))) return;
    if (!code && COUNTED.test(text.slice(end))) return;
    if (/^\s*(?:each|per (?:person|developer|seller|invoice|payment|transaction|head)|average|ticket)/i.test(text.slice(end))) return;
    const per = PER_MONTH[(often || oftenWord || 'month').toLowerCase().replace(/\./g, '')] ?? 1;
    const yearly = !often && !oftenWord && /\b(?:annual(?:ly)?|yearly|per (?:year|annum)|a year)\b/.test(lower.slice(Math.max(0, start - 40), start) + lower.slice(end, end + 20));
    found.push({ group: 'money', field: 'volume', start, end, weight: weight + (often || oftenWord ? 1 : 0), code,
      monthly: number * (yearly ? 1 / 12 : per) * (code ? worth(code, after ?? sign ?? sign2) : named ? worth(named.code, named.word) : 1) });
  };
  for (const m of text.matchAll(RANGE)) take(m, 5);
  for (const m of text.matchAll(AMOUNT)) take(m, 4);
  for (const m of text.matchAll(SAID_AMOUNT)) take(m, 4);
  return found;
}

const band = monthly => monthly < 1e5 ? 'under-100k' : monthly <= 1e6 ? '100k-1m' : 'over-1m';
const VAGUE = [
  ['over-1m', 4, /\b(?:millions (?:a|per|every) (?:month|week)|several million|tens of millions|crores (?:a|per|every) month)(?!\w)/gi],
  ['100k-1m', 4, /\bhundreds of thousands(?!\w)/gi],
  ['under-100k', 4, /\b(?:tens of thousands|a few thousand|small (?:volumes?|amounts?)|low volumes?|just (?:a few|small) payments)(?!\w)/gi],
];

// The reading itself. It returns the brief's fields, which of them were said, and the words
// each was read from.
export function read(raw) {
  const text = plain(raw ?? ''), lower = text.toLowerCase();
  const found = [];

  // Money: currencies by name, amounts, and the brief's own words for a volume.
  for (const [code, re] of MONEY_PATTERNS) found.push(...each(re, text, m => ({ group: 'money', field: 'currency', value: code, start: m.index, end: m.index + m[0].length, weight: 3 })));
  found.push(...amounts(text, lower));
  for (const [value, words] of Object.entries(SAY.volume)) found.push(...each(anyOf([words]), text, m => ({ group: 'money', field: 'volume', value, start: m.index, end: m.index + m[0].length, weight: 10 })));
  for (const [value, weight, re] of VAGUE) found.push(...each(re, text, m => ({ group: 'money', field: 'volume', value, start: m.index, end: m.index + m[0].length, weight })));
  // "from dollars to rupees", "USD/INR": the order money is named in is the way it goes.
  const PAIR = new RegExp(String.raw`(?:\bfrom\s+)?(${MONEY_WORDS}|us\$|s\$|\$|€|£|₹)\s*(?:to|into|->|=>|>|/|for)\s*(${MONEY_WORDS}|₹|\$|€|£)`, 'gi');
  found.push(...each(PAIR, text, m => {
    const from = wordCode(m[1]) ?? SIGN_CODE(m[1]), to = wordCode(m[2]) ?? SIGN_CODE(m[2]);
    if (!from || !to || from === to || (from !== 'INR' && to !== 'INR')) return null;
    return { group: 'money', field: 'pair', value: [from, to], start: m.index, end: m.index + m[0].length, weight: 8 };
  }));
  const money = keep(found.filter(one => one.group === 'money'));

  // Facts: what the business is and does, how it connects and when.
  const facts = [];
  for (const { field, value, weight, re } of RULES) facts.push(...each(re, text, m => {
    const start = m.index, end = start + m[0].length;
    if (field === 'use' && ['money-gaming', 'third-party-accounts'].includes(value) && DENIED.test(text.slice(Math.max(0, start - 24), start))) return null;
    if (money.some(one => overlaps(one, { start, end }))) return null;
    return { group: 'facts', field, value, start, end, weight };
  }));
  const kept = keep(facts);

  // Flows: the words that move money, read apart from the facts they may share words with.
  const flows = keep(FLOWS.flatMap(([value, weight, source]) => each(pattern(source), text, m => ({ group: 'flow', field: 'flow', value, start: m.index, end: m.index + m[0].length, weight }))));

  // Places, and whose each is. A place inside a currency's name is no place.
  const places = keep(PLACE_PATTERNS.flatMap(([name, re]) => each(re, text, m => ({ group: 'place', field: 'place', value: name, start: m.index, end: m.index + m[0].length, weight: m[0].length }))))
    .filter(one => !money.some(other => overlaps(one, other)))
    .map(one => {
      // What comes before a place says more than what follows it: "into Indian bank accounts"
      // is where the money goes, though a bank follows.
      const before = text.slice(Math.max(0, one.start - 60), one.start), after = text.slice(one.end, one.end + 50);
      const traded = BEFORE.home.test(before) ? null : TRADED.in.test(before) ? 'in' : TRADED.out.test(before) ? 'out' : null;
      const role = (/\bfrom\s+(?:the\s+)?$/i.test(before) && SPEAKS_FROM.test(after) ? 'home' : RELATION.test(before) ? 'payee' : null)
        ?? (traded && (traded === 'in' ? 'payer' : 'payee'))
        ?? ['home', 'payee', 'payer', 'with'].find(name => BEFORE[name].test(before))
        ?? ['payee', 'payer', 'with'].find(name => AFTER_PLACE[name].test(after))
        ?? ['payee', 'payer', 'with'].find(name => BARE[name].test(before))
        ?? (AFTER_PLACE.home.test(after) ? 'home' : null);
      return { ...one, role, traded };
    });

  const heard = new Set(), marks = [];
  const mark = (one, field) => marks.push({ start: one.start, end: one.end, field });

  // Where the business is, and who is on the other side. One end is always India.
  const india = places.filter(one => one.value === 'India'), abroad = places.filter(one => one.value !== 'India');
  const home = places.find(one => one.role === 'home');
  const indiaOther = india.find(one => one.role && one.role !== 'home');
  const abroadOther = abroad.find(one => one.role && one.role !== 'home');
  const flowScore = { in: 0, out: 0 };
  for (const one of flows) flowScore[one.value] += one.weight;
  for (const one of places) if (one.traded) flowScore[one.traded] += 3;
  const flowWay = flowScore.in > flowScore.out ? 'in' : flowScore.out ? 'out' : null;
  // Money that plainly goes to India, or plainly leaves it, from where each place stands.
  const toIndia = indiaOther?.role === 'payee' || abroadOther?.role === 'payer';
  const fromIndia = !toIndia && (indiaOther?.role === 'payer' || (abroadOther?.role === 'payee' && (!home || home.value === 'India')));
  let jurisdiction = UNSTATED, market = 'India', homeIndia = false;
  if (home) {
    homeIndia = home.value === 'India';
    jurisdiction = home.value;
    heard.add('jurisdiction');
    if (homeIndia) market = abroad.find(one => one.role && one.role !== 'home')?.value ?? abroad[0]?.value ?? UNSTATED;
  } else if (toIndia || fromIndia) {
    // The business is the side that pays, unless its own words say it is the one paid.
    homeIndia = toIndia === (flowWay === 'in');
    const away = abroadOther?.value ?? abroad[0]?.value;
    if (homeIndia) { jurisdiction = 'India'; market = away ?? UNSTATED; }
    else if (away) { jurisdiction = away; heard.add('jurisdiction'); }
  } else if (indiaOther || (india.length && !abroadOther)) {
    if (abroad.length) { jurisdiction = abroad[0].value; heard.add('jurisdiction'); }
  } else if (abroadOther) {
    homeIndia = true;
    jurisdiction = 'India';
    market = abroadOther.value;
  } else if (abroad.length) {
    jurisdiction = abroad[0].value;
    heard.add('jurisdiction');
  }
  if (market !== UNSTATED && (market !== 'India' || india.length)) heard.add('market');
  for (const one of places) mark(one, one.value === jurisdiction && one.role !== 'payee' && one.role !== 'payer' ? 'jurisdiction' : 'market');

  // Single fields: the surest reading of each, and for what the business is and does, the
  // reading said most.
  const best = field => {
    const all = kept.filter(one => one.field === field);
    if (!all.length) return null;
    const score = new Map();
    for (const one of all) score.set(one.value, (score.get(one.value) ?? 0) + one.weight);
    const blockedUse = field === 'use' && all.find(one => ['money-gaming', 'third-party-accounts'].includes(one.value));
    const value = blockedUse?.value ?? [...score.entries()].sort((a, b) => b[1] - a[1] || all.findIndex(one => one.value === a[0]) - all.findIndex(one => one.value === b[0]))[0][0];
    for (const one of all.filter(one => one.value === value)) mark(one, field);
    heard.add(field);
    return value;
  };
  const input = {};
  input.industry = best('industry') ?? 'other';
  input.audience = best('audience') ?? 'merchant';
  // Both an API and files is the hybrid, however it was put.
  const ways = kept.filter(one => one.field === 'integration');
  if (ways.some(one => one.value === 'hybrid') || (ways.some(one => one.value === 'api') && ways.some(one => one.value === 'manual'))) {
    input.integration = 'hybrid';
    ways.forEach(one => mark(one, 'integration'));
    heard.add('integration');
  } else input.integration = best('integration') ?? 'evaluating';
  input.timeline = best('timeline') ?? 'evaluating';
  input.use = best('use') ?? ({ marketplace: 'platform-payouts', commerce: 'merchant-settlement' }[input.industry]
    ?? { otc: 'otc-technology', liquidity: 'treasury-liquidity' }[input.audience] ?? 'supplier-payments');

  // Which way the money goes: as said outright, else from whose side each place is on, else
  // from the words that move money.
  const pair = money.find(one => one.field === 'pair');
  const said = kept.filter(one => one.field === 'direction');
  let direction = null;
  if (said.length) {
    const top = Math.max(...said.map(one => one.weight)), ways = new Set(said.filter(one => one.weight === top).map(one => one.value));
    direction = ways.has('both') || (ways.has('to-india') && ways.has('from-india')) ? (ways.has('undecided') ? 'undecided' : 'both') : [...ways][0];
    if (pair && pair.weight > top) direction = pair.value[1] === 'INR' ? 'to-india' : 'from-india';
    said.filter(one => one.value === direction || direction === 'both').forEach(one => mark(one, 'direction'));
  } else if (pair) {
    direction = pair.value[1] === 'INR' ? 'to-india' : 'from-india';
  } else if (toIndia) {
    direction = 'to-india';
  } else if (fromIndia) {
    direction = 'from-india';
  } else if (flowWay) {
    // Paid with no place named: a business that is paid and wants rupees is most likely in India.
    if (flowWay === 'in' && !home && !abroad.length) { homeIndia = true; jurisdiction = 'India'; if (market === 'India') market = UNSTATED; }
    direction = (flowWay === 'in') === homeIndia ? 'to-india' : 'from-india';
    flows.filter(one => one.value === flowWay).forEach(one => mark(one, 'direction'));
  }
  if (direction) heard.add('direction');
  input.direction = direction ?? 'to-india';
  input.jurisdiction = jurisdiction;
  input.market = market;

  // The money on each side. The rupee is India's; the other is what was named, else the
  // money of the place abroad, else the dollar.
  const order = money.filter(one => one.field === 'currency' || (one.field === 'volume' && one.code));
  const away = pair?.value.find(code => code !== 'INR') ?? order.map(one => one.value ?? one.code).find(code => code && code !== 'INR');
  const place = [input.jurisdiction, input.market].find(name => name !== 'India' && name !== UNSTATED);
  const other = away ?? HOME_MONEY[place] ?? 'USD';
  if (away) heard.add('currency');
  for (const one of money.filter(one => one.field === 'currency' || one.field === 'pair')) mark(one, 'currency');
  if (input.direction === 'from-india') { input.currency = 'INR'; input.settlementCurrency = other; }
  else if (pair && ['both', 'undecided'].includes(input.direction)) { [input.currency, input.settlementCurrency] = pair.value; }
  else { input.currency = other; input.settlementCurrency = 'INR'; }

  // About how much a month: the brief's own words, an amount with how often, or the largest.
  const volumes = money.filter(one => one.field === 'volume');
  const sure = volumes.find(one => one.value) ?? volumes.filter(one => one.weight === 5).sort((a, b) => b.monthly - a.monthly)[0] ?? volumes.sort((a, b) => b.monthly - a.monthly)[0];
  if (sure) { input.volume = sure.value ?? band(sure.monthly); heard.add('volume'); mark(sure, 'volume'); }
  else input.volume = 'evaluating';

  const ordered = ['industry', 'jurisdiction', 'market', 'audience', 'use', 'direction', 'currency', 'settlementCurrency', 'volume', 'integration', 'timeline'];
  if (heard.has('currency')) heard.add('settlementCurrency');
  return {
    input: Object.fromEntries(ordered.map(field => [field, input[field]])),
    heard,
    marks: marks.sort((a, b) => a.start - b.start || b.end - a.end).filter((one, i, all) => !all.slice(0, i).some(other => overlaps(one, other))),
  };
}

// The same words as the strip on the first screen tells them: the pair of currencies its coins
// carry, the way the money goes and the amount. Only what was said is there: a side that was not
// named is left out, and so is an amount. Nothing is told of an activity INRSettle does not accept.
// A country goes by the short name the world knows it by.
const BRIEFLY = { 'United Arab Emirates': 'UAE', 'United Kingdom': 'UK', 'United States': 'USA', 'Not stated': '' };
const placed = name => (BRIEFLY[name] ?? name).toUpperCase();
export function legend(words) {
  const { input, heard, marks } = read(words);
  if (!heard.size || blocked(input)) return null;
  const outward = input.direction === 'from-india', abroad = outward ? input.settlementCurrency : input.currency;
  const [home, other] = [placed(input.jurisdiction), placed(input.market)], far = home === 'INDIA' ? other : home, amount = marks.find(mark => mark.field === 'volume');
  return {
    from: input.currency, to: input.settlementCurrency, abroad, outward, direction: input.direction,
    route: far && far !== 'INDIA' ? (outward ? `INDIA → ${far}` : `${far} → INDIA`) : outward ? 'OUT OF INDIA' : 'INTO INDIA',
    amount: amount && /\d/.test(words.slice(amount.start, amount.end)) ? words.slice(amount.start, amount.end).replace(/^(?:about|around|roughly|approximately|approx\.?|some|~)\s*/i, '').toUpperCase() : '',
  };
}
