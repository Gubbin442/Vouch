// Turns facts about a source into a 0-100 credibility score and plain-language reasons.
// Every point comes from something in the data, so the rating can be explained to the visitor.
export function rate(source, thisYear = new Date().getFullYear()) {
  if (source.kind === 'stat') {
    return {
      score: 90,
      label: 'Official data',
      reasons: [
        'Published by the World Bank from national statistics offices',
        `Figure is for ${source.year}`,
      ],
    };
  }
  let score = 0;
  const reasons = [];

  if (source.peerReviewed) {
    score += 35;
    reasons.push(`Published in a peer-reviewed journal${source.venue ? ` (${source.venue})` : ''}`);
  } else {
    score += 10;
    reasons.push('Not confirmed as peer-reviewed');
  }
  if (source.type === 'review') {
    score += 10;
    reasons.push('A review that weighs many studies, not just one');
  }

  const c = source.citations || 0;
  score += Math.min(30, Math.round(10 * Math.log10(1 + c)));
  reasons.push(c === 0 ? 'Not yet cited by other papers' : `Cited by ${c.toLocaleString('en-US')} other paper${c === 1 ? '' : 's'}`);

  const age = source.year ? thisYear - source.year : null;
  if (age === null) reasons.push('Publication year unknown');
  else {
    score += age <= 5 ? 15 : age <= 10 ? 10 : age <= 20 ? 5 : 2;
    reasons.push(age <= 5 ? `Recent (${source.year})` : `Published in ${source.year}`);
  }

  if (source.doi) score += 5;
  if (source.authors?.length) score += 5;
  else reasons.push('No named authors');

  score = Math.max(0, Math.min(100, score));
  const label = score >= 70 ? 'Strong' : score >= 45 ? 'Moderate' : 'Limited';
  return { score, label, reasons };
}
