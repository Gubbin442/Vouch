import { getJson } from './http.js';
import { config } from './config.js';

const FIELDS = 'id,doi,display_name,publication_year,cited_by_count,authorships,primary_location,type,is_retracted,abstract_inverted_index,open_access';

// OpenAlex stores abstracts as {word: [positions]}; this puts the words back in order.
export function rebuildAbstract(index) {
  if (!index) return '';
  const words = [];
  for (const [word, positions] of Object.entries(index)) for (const p of positions) words[p] = word;
  return words.join(' ').replace(/\s+/g, ' ').trim();
}

export function mapWork(w) {
  const source = w.primary_location?.source || {};
  const doi = w.doi ? w.doi.replace(/^https?:\/\/doi\.org\//i, '') : '';
  return {
    kind: 'paper',
    provider: 'OpenAlex',
    title: w.display_name || 'Untitled',
    authors: (w.authorships || []).map((a) => a.author?.display_name).filter(Boolean),
    year: w.publication_year || null,
    venue: source.display_name || '',
    type: w.type || '',
    peerReviewed: source.type === 'journal' && w.type !== 'preprint',
    citations: w.cited_by_count || 0,
    doi,
    url: doi ? `https://doi.org/${doi}` : w.primary_location?.landing_page_url || w.id,
    freeUrl: w.open_access?.oa_url || '',
    retracted: Boolean(w.is_retracted),
    abstract: rebuildAbstract(w.abstract_inverted_index),
  };
}

export async function searchOpenAlex(query, { perPage = 15 } = {}) {
  const c = config();
  const params = new URLSearchParams({
    search: query,
    filter: 'is_retracted:false,type:article|review',
    per_page: String(perPage),
    select: FIELDS,
  });
  if (c.openalexKey) params.set('api_key', c.openalexKey);
  if (c.mailto) params.set('mailto', c.mailto);
  const data = await getJson(`https://api.openalex.org/works?${params}`);
  return (data.results || []).map(mapWork);
}
