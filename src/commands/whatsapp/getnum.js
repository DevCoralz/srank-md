const API_BASE = 'https://api.omegatech.app/api/tools/Smsverify';
const API_KEY = process.env.SMSVERIFY_API_KEY || '8f70528320967c790d1f1ebddabf181563c196d8';
const SERVERS = [36, 39];

// Common phone dialing code -> country name hint.
const DIAL_CODE_MAP = {
  '1': 'united states',
  '7': 'russia',
  '20': 'egypt',
  '27': 'south africa',
  '30': 'greece',
  '31': 'netherlands',
  '32': 'belgium',
  '33': 'france',
  '34': 'spain',
  '36': 'hungary',
  '39': 'italy',
  '40': 'romania',
  '41': 'switzerland',
  '43': 'austria',
  '44': 'united kingdom',
  '45': 'denmark',
  '46': 'sweden',
  '47': 'norway',
  '48': 'poland',
  '49': 'germany',
  '52': 'mexico',
  '55': 'brazil',
  '60': 'malaysia',
  '61': 'australia',
  '62': 'indonesia',
  '63': 'philippines',
  '64': 'new zealand',
  '81': 'japan',
  '82': 'south korea',
  '84': 'vietnam',
  '86': 'china',
  '90': 'turkey',
  '91': 'india',
  '233': 'ghana',
  '234': 'nigeria',
  '254': 'kenya',
  '351': 'portugal',
  '358': 'finland',
  '370': 'lithuania',
  '371': 'latvia',
  '372': 'estonia',
  '373': 'moldova',
  '374': 'armenia',
  '375': 'belarus',
  '380': 'ukraine',
  '381': 'serbia',
  '385': 'croatia',
  '386': 'slovenia',
  '420': 'czech republic',
  '421': 'slovakia',
  '966': 'saudi arabia',
  '971': 'united arab emirates',
  '992': 'tajikistan',
  '993': 'turkmenistan',
  '994': 'azerbaijan',
  '995': 'georgia',
  '996': 'kyrgyzstan',
  '998': 'uzbekistan',
};

const SERVICE_ALIASES = {
  wa: 'whatsapp', whatsapp: 'whatsapp',
  tg: 'telegram', telegram: 'telegram',
  ig: 'instagram', instagram: 'instagram',
  fb: 'facebook', facebook: 'facebook',
  go: 'google', google: 'google',
  tw: 'twitter', twitter: 'twitter', x: 'twitter',
};

let countriesCache = null;
let countriesCacheAt = 0;

async function fetchCountries() {
  if (countriesCache && Date.now() - countriesCacheAt < 10 * 60 * 1000) return countriesCache;
  const out = [];
  for (const sid of SERVERS) {
    try {
      const res = await fetch(`https://smsverify.com.ng/api/v1/countries?api_key=${API_KEY}&server_id=${sid}`);
      const json = await res.json();
      if (json?.status === 'success' && Array.isArray(json.countries)) {
        for (const c of json.countries) out.push({ server: sid, id: c.id, name: c.name, code: c.code, country_id: c.country_id });
      }
    } catch {}
  }
  countriesCache = out;
  countriesCacheAt = Date.now();
  return out;
}

async function countryCandidates(input) {
  const countries = await fetchCountries();
  const q = String(input).trim().toLowerCase();
  // dial code map (phone calling codes like 234, 1)
  if (DIAL_CODE_MAP[q]) {
    const name = DIAL_CODE_MAP[q];
    const m = countries.filter((c) => c.name.toLowerCase().includes(name));
    if (m.length) return m;
  }
  // row id
  let m = countries.filter((c) => String(c.id) === q);
  if (m.length) return m;
  // country_id
  m = countries.filter((c) => String(c.country_id).toLowerCase() === q);
  if (m.length) return m;
  // ISO code (code field)
  m = countries.filter((c) => String(c.code).toLowerCase() === q);
  if (m.length) return m;
  // name contains
  m = countries.filter((c) => c.name.toLowerCase().includes(q) || q.includes(c.name.toLowerCase()));
  if (m.length) return m;
  return [];
}

async function resolveCountry(input) {
  const c = await countryCandidates(input);
  return c.length ? c[0] : null;
}

async function resolveService(countryRow, serviceInput) {
  const q = String(serviceInput).trim().toLowerCase();
  const code = SERVICE_ALIASES[q] || q;
  try {
    const res = await fetch(`https://smsverify.com.ng/api/v1/services?api_key=${API_KEY}&server_id=${countryRow.server}&country=${countryRow.id}`);
    const json = await res.json();
    if (json?.status === 'success' && Array.isArray(json.services)) {
      const candidates = json.services.filter((s) => s.code.toLowerCase() === code || s.name.toLowerCase() === code || s.name.toLowerCase().includes(code));
      if (candidates.length) {
        candidates.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
        return { code: candidates[0].code, found: true };
      }
    }
  } catch {}
  return { code, found: false };
}

async function call(action, params = {}) {
  const url = new URL(API_BASE);
  url.searchParams.set('action', action);
  url.searchParams.set('api_key', API_KEY);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
  }
  const response = await fetch(url);
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

export default {
  name: 'getnum',
  aliases: ['getnumber', 'smsnum'],
  category: 'tools',
  description: 'Get a virtual number for SMS verification.',
  usage: '.getnum <country> <service>',
  async execute(ctx) {
    const [countryArg, ...rest] = ctx.args;
    const serviceArg = rest.join(' ').trim();
    if (!countryArg || !serviceArg) {
      return ctx.reply(`Usage: ${ctx.settings.prefix}getnum <country> <service>  (e.g. .getnum nigeria whatsapp)`);
    }

    await ctx.reply('⏳ Fetching a number…');

    const candidates = await countryCandidates(countryArg);
    if (!candidates.length) {
      return ctx.reply(`❌ unknown country: ${countryArg}`);
    }

    // Prefer a country row that actually has the requested service.
    let countryRow = candidates[0];
    let resolved = await resolveService(countryRow, serviceArg);
    if (!resolved.found) {
      for (const row of candidates.slice(1)) {
        const r = await resolveService(row, serviceArg);
        if (r.found) { countryRow = row; resolved = r; break; }
      }
    }
    const serviceCode = resolved.code;

    const result = await call('get_number', { country: countryRow.id, service: serviceCode });
    const data = result?.data;
    const raw = (typeof data === 'string' ? data : data?.raw || (typeof data === 'object' ? JSON.stringify(data) : '')) || '';

    if (!result?.success) {
      return ctx.reply(`❌ ${result?.error || 'request failed'}`);
    }

    const text = String(raw).trim();
    if (/^BAD_/i.test(text) || /^NO_BALANCE/i.test(text) || /^ERROR/i.test(text)) {
      if (/NO_BALANCE/i.test(text)) return ctx.reply('❌ no balance. fund your smsverify account.');
      if (/BAD_SERVICE/i.test(text)) return ctx.reply(`❌ bad service: ${serviceArg}`);
      return ctx.reply(`❌ ${text.toLowerCase()}`);
    }

    const match = text.match(/ACCESS_NUMBER:([^:]+):(.+)/);
    if (match) {
      const [, id, number] = match;
      return ctx.reply(
        [
          '📱 virtual number',
          `number : ${number.trim()}`,
          `id     : ${id.trim()}`,
          `country: ${countryRow.name}`,
          '',
          `use ${ctx.settings.prefix}getsms ${id.trim()} to fetch the code.`,
        ].join('\n'),
      );
    }

    return ctx.reply(`📱 ${text}`);
  },
};