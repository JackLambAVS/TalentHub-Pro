const API_URL = 'https://9phvhe1kj3.execute-api.us-east-1.amazonaws.com/prod';
const CLOUDFRONT = 'https://d3iap1os5v86hp.cloudfront.net';

// Fetch full candidate details (includes summary) if not already present
export async function fetchFullDetails(candidate) {
  if (candidate.summary) return candidate;
  try {
    const res  = await fetch(`${API_URL}/api/candidate/${candidate.id}/details`);
    const data = await res.json();
    return data.ok ? data.candidate : candidate;
  } catch {
    return candidate;
  }
}

export function formatOne(c) {
  const skills   = (c.skills || []).join(', ');
  const summary  = c.summary || c.bio || c.description || '';
  const contact  = [c.email, c.phone].filter(Boolean).join(' | ');
  const meta     = [
    c.experience != null ? `${c.experience} yr${c.experience === 1 ? '' : 's'} experience` : null,
    c.location || null,
  ].filter(Boolean).join(' | ');

  return [
    `${c.name || 'Unknown'}${c.title ? ` — ${c.title}` : ''}`,
    meta       || null,
    skills     ? `Skills: ${skills}` : null,
    summary    ? `\nSummary:\n${summary}` : null,
    contact    ? `\nContact: ${contact}` : null,
  ].filter(Boolean).join('\n');
}

export function buildBulkText(candidates) {
  return candidates
    .map((c, i) => `[${i + 1}] ${formatOne(c)}`)
    .join('\n\n────────────────────────\n\n');
}

export function buildBulkMailto(candidates) {
  const names   = candidates.map(c => c.name).join(', ');
  const subject = `Candidate Profile${candidates.length > 1 ? 's' : ''} — ${names}`;
  const body = [
    'Hi,',
    '',
    `Please find below ${candidates.length} candidate profile${candidates.length > 1 ? 's' : ''} for your review:`,
    '',
    ...candidates.flatMap((c, i) => [
      '════════════════════════════',
      `CANDIDATE ${i + 1} OF ${candidates.length}`,
      '════════════════════════════',
      formatOne(c),
      '',
    ]),
    '────────────────────────────',
    'Resumes available in TalentHub Pro (internal access required).',
    `${CLOUDFRONT}/candidates`,
  ].join('\n');

  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

// Deep link to a specific candidate profile
export function candidateLink(id) {
  return `${CLOUDFRONT}/candidates/${id}`;
}

export const MAX_EXPORT = 10;
