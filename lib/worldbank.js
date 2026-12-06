import { getJson } from './http.js';

// A hand-picked list of common World Bank numbers. "words" are what a question has to mention.
// unit: number | usd | percent | years | per1000 | per100 | rate | index | perkm2 | tons
export const INDICATORS = [
  ['SP.POP.TOTL', 'Population', 'number', ['population', 'how many people', 'inhabitants']],
  ['SP.POP.GROW', 'Population growth', 'percent', ['population growth']],
  ['EN.POP.DNST', 'Population density', 'perkm2', ['population density', 'densely populated']],
  ['SP.URB.TOTL.IN.ZS', 'Urban population', 'percent', ['urban population', 'live in cities', 'urbanization']],
  ['SP.RUR.TOTL.ZS', 'Rural population', 'percent', ['rural population']],
  ['SP.POP.65UP.TO.ZS', 'Population aged 65 and over', 'percent', ['aged 65', 'over 65', 'elderly population']],
  ['SP.POP.0014.TO.ZS', 'Population aged 0 to 14', 'percent', ['under 15', 'aged 0-14', 'child population']],
  ['NY.GDP.PCAP.CD', 'GDP per person', 'usd', ['gdp per capita', 'gdp per person']],
  ['NY.GDP.MKTP.KD.ZG', 'GDP growth', 'percent', ['gdp growth', 'economic growth', 'economy grow']],
  ['NY.GDP.MKTP.CD', 'GDP', 'usd', ['gdp', 'gross domestic product', 'size of the economy']],
  ['NY.GNP.PCAP.CD', 'Income per person (GNI)', 'usd', ['gni per capita', 'income per capita', 'average income']],
  ['FP.CPI.TOTL.ZG', 'Inflation', 'percent', ['inflation']],
  ['SL.UEM.TOTL.ZS', 'Unemployment', 'percent', ['unemployment', 'unemployed', 'jobless']],
  ['SL.TLF.CACT.FE.ZS', 'Women in the labor force', 'percent', ['female labor force', 'women in the workforce', 'women working']],
  ['SI.POV.DDAY', 'People in extreme poverty', 'percent', ['extreme poverty', 'poverty rate', 'poverty']],
  ['SI.POV.GINI', 'Income inequality (Gini index)', 'index', ['gini', 'income inequality', 'inequality']],
  ['GC.DOD.TOTL.GD.ZS', 'Government debt', 'percent-gdp', ['government debt', 'national debt', 'public debt']],
  ['NE.EXP.GNFS.ZS', 'Exports', 'percent-gdp', ['exports']],
  ['NE.IMP.GNFS.ZS', 'Imports', 'percent-gdp', ['imports']],
  ['MS.MIL.XPND.GD.ZS', 'Military spending', 'percent-gdp', ['military spending', 'defense spending', 'military expenditure']],
  ['SE.XPD.TOTL.GD.ZS', 'Government spending on education', 'percent-gdp', ['education spending', 'spending on education', 'spend on education']],
  ['SH.XPD.CHEX.GD.ZS', 'Health spending', 'percent-gdp', ['health spending', 'healthcare spending', 'spend on health']],
  ['SP.DYN.LE00.IN', 'Life expectancy at birth', 'years', ['life expectancy', 'how long do people live']],
  ['SP.DYN.IMRT.IN', 'Infant mortality', 'per1000', ['infant mortality']],
  ['SH.DYN.MORT', 'Deaths of children under five', 'per1000', ['child mortality', 'under-five mortality', 'under 5 mortality']],
  ['SP.DYN.TFRT.IN', 'Births per woman', 'rate', ['fertility rate', 'births per woman', 'fertility']],
  ['SP.DYN.CBRT.IN', 'Birth rate', 'per1000', ['birth rate']],
  ['SP.DYN.CDRT.IN', 'Death rate', 'per1000', ['death rate', 'mortality rate']],
  ['SH.MED.PHYS.ZS', 'Doctors', 'per1000', ['doctors per', 'physicians per', 'number of doctors']],
  ['SH.H2O.BASW.ZS', 'People with basic drinking water', 'percent', ['drinking water', 'clean water', 'access to water']],
  ['SE.ADT.LITR.ZS', 'Adult literacy', 'percent', ['literacy', 'can read', 'literate']],
  ['SE.PRM.ENRR', 'Primary school enrollment', 'percent', ['primary school enrollment', 'primary enrollment']],
  ['SE.SEC.ENRR', 'Secondary school enrollment', 'percent', ['secondary school enrollment', 'high school enrollment', 'secondary enrollment']],
  ['SE.TER.ENRR', 'College enrollment', 'percent', ['college enrollment', 'university enrollment', 'tertiary enrollment']],
  ['IT.NET.USER.ZS', 'People using the internet', 'percent', ['internet users', 'internet access', 'use the internet', 'internet usage']],
  ['IT.CEL.SETS.P2', 'Mobile phone subscriptions', 'per100', ['mobile subscriptions', 'cell phone subscriptions', 'mobile phones']],
  ['EG.ELC.ACCS.ZS', 'People with electricity', 'percent', ['access to electricity', 'have electricity', 'electricity access']],
  ['EG.FEC.RNEW.ZS', 'Renewable energy share', 'percent', ['renewable energy']],
  ['EN.GHG.CO2.PC.CE.AR5', 'CO2 emissions per person', 'tons', ['co2 per capita', 'co2 emissions', 'carbon emissions', 'carbon dioxide emissions']],
  ['AG.LND.FRST.ZS', 'Forest area', 'percent-land', ['forest area', 'forest cover', 'forested']],
  ['AG.LND.AGRI.ZS', 'Farmland', 'percent-land', ['agricultural land', 'farmland']],
  ['ST.INT.ARVL', 'International tourist arrivals', 'number', ['tourist arrivals', 'tourists visit', 'tourism']],
  ['SM.POP.NETM', 'Net migration', 'number', ['net migration', 'immigration']],
].map(([id, label, unit, words]) => ({ id, label, unit, words }));

const ALIASES = {
  WLD: ['world', 'worldwide', 'global', 'globally', 'earth'],
  USA: ['united states', 'usa', 'u.s.', 'america', 'the us'],
  GBR: ['united kingdom', 'uk', 'britain', 'england'],
  KOR: ['south korea'], PRK: ['north korea'], RUS: ['russia'], CHN: ['china'], IND: ['india'],
  JPN: ['japan'], DEU: ['germany'], FRA: ['france'], BRA: ['brazil'], MEX: ['mexico'], CAN: ['canada'],
  AUS: ['australia'], ITA: ['italy'], ESP: ['spain'], NGA: ['nigeria'], EGY: ['egypt'], TUR: ['turkey', 'türkiye'],
  IRN: ['iran'], VNM: ['vietnam'], ZAF: ['south africa'], IDN: ['indonesia'], PAK: ['pakistan'],
  EUU: ['european union'],
};

let countryCache = null;
// Returns [[lowercase name, ISO3 code, display name], ...], longest names first.
export async function countries() {
  if (countryCache) return countryCache;
  const list = [];
  const display = {};
  try {
    const data = await getJson('https://api.worldbank.org/v2/country?format=json&per_page=400');
    for (const c of data[1] || []) {
      if (c.region?.value === 'Aggregates' && c.id !== 'WLD' && c.id !== 'EUU') continue;
      display[c.id] = c.name;
      list.push([c.name.toLowerCase(), c.id, c.name]);
    }
  } catch {
    // Offline or blocked: the aliases below still cover the most asked-about places.
  }
  for (const [id, names] of Object.entries(ALIASES)) {
    for (const n of names) list.push([n, id, display[id] || n.replace(/\b\w/g, (ch) => ch.toUpperCase())]);
  }
  list.sort((a, b) => b[0].length - a[0].length);
  if (Object.keys(display).length) countryCache = list;
  return list;
}

function hasPhrase(text, phrase) {
  const esc = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z])${esc}([^a-z]|$)`, 'i').test(text);
}

// Looks for "a number we know" + "a place" in the question. Returns null if it isn't a statistics question.
export async function detectStat(question) {
  const q = question.toLowerCase();
  let best = null;
  for (const ind of INDICATORS) {
    for (const w of ind.words) {
      if (hasPhrase(q, w) && (!best || w.length > best.word.length)) best = { ind, word: w };
    }
  }
  if (!best) return null;
  const place = (await countries()).find(([name]) => hasPhrase(q, name));
  if (!place) return null; // No place named: treat it as a research question, not a lookup.
  return { indicator: best.ind, iso: place[1], country: place[2] };
}

export function formatValue(value, unit) {
  const n = Number(value);
  const big = (x) => {
    const abs = Math.abs(x);
    if (abs >= 1e12) return `${(x / 1e12).toFixed(2)} trillion`;
    if (abs >= 1e9) return `${(x / 1e9).toFixed(2)} billion`;
    if (abs >= 1e6) return `${(x / 1e6).toFixed(1)} million`;
    return Math.round(x).toLocaleString('en-US');
  };
  const dec = (x, d = 1) => x.toLocaleString('en-US', { maximumFractionDigits: d });
  switch (unit) {
    case 'number': return big(n);
    case 'usd': return `$${big(n)}`;
    case 'percent': return `${dec(n)}%`;
    case 'percent-gdp': return `${dec(n)}% of GDP`;
    case 'percent-land': return `${dec(n)}% of land area`;
    case 'years': return `${dec(n)} years`;
    case 'per1000': return `${dec(n)} per 1,000 people`;
    case 'per100': return `${dec(n)} per 100 people`;
    case 'perkm2': return `${dec(n)} people per square kilometer`;
    case 'tons': return `${dec(n, 2)} metric tons`;
    default: return dec(n, 2);
  }
}

export async function getStat({ indicator, iso, country }) {
  const data = await getJson(
    `https://api.worldbank.org/v2/country/${iso}/indicator/${indicator.id}?format=json&mrnev=1`
  );
  const row = (data[1] || []).find((r) => r.value !== null && r.value !== undefined);
  if (!row) return null;
  const value = formatValue(row.value, indicator.unit);
  const place = row.country?.value || country;
  return {
    kind: 'stat',
    provider: 'World Bank',
    title: `${indicator.label}, ${place}`,
    authors: ['World Bank'],
    year: Number(row.date) || null,
    venue: 'World Development Indicators',
    url: `https://data.worldbank.org/indicator/${indicator.id}?locations=${row.country?.id || iso}`,
    freeUrl: '',
    citations: null,
    statLabel: indicator.label,
    statPlace: place,
    statValue: value,
    officialName: row.indicator?.value || indicator.label,
    abstract: `${indicator.label} in ${place} was ${value} in ${row.date}. Official series: ${row.indicator?.value || indicator.label}.`,
  };
}
