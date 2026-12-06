import { getJson } from './http.js';
import { config } from './config.js';

export function mapItem(it) {
  const year = it.issued?.['date-parts']?.[0]?.[0] || null;
  return {
    kind: 'paper',
    provider: 'Crossref',
    title: (it.title && it.title[0]) || 'Untitled',
    authors: (it.author || []).map((a) => [a.given, a.family].filter(Boolean).join(' ') || a.name).filter(Boolean),
    year,
    venue: (it['container-title'] && it['container-title'][0]) || '',
    type: it.type === 'journal-article' ? 'article' : it.type || '',
    peerReviewed: it.type === 'journal-article',
    citations: it['is-referenced-by-count'] || 0,
    doi: it.DOI || '',
    url: it.DOI ? `https://doi.org/${it.DOI}` : it.URL || '',
    freeUrl: '',
    retracted: false,
    abstract: (it.abstract || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
  };
}

export async function searchCrossref(query, { rows = 15 } = {}) {
  const c = config();
  const params = new URLSearchParams({
    query,
    rows: String(rows),
    filter: 'type:journal-article',
    select: 'DOI,URL,title,author,container-title,is-referenced-by-count,issued,abstract,type',
  });
  if (c.mailto) params.set('mailto', c.mailto);
  const data = await getJson(`https://api.crossref.org/works?${params}`);
  return (data.message?.items || []).map(mapItem);
}
