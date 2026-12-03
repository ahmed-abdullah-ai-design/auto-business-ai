// P8: skills economy matching - deterministic skill-overlap scoring (no fake AI).
// Tokenizes skill lists (Arabic/English, comma/space separated) and scores overlap.
function tokens(s) {
  return String(s || '').toLowerCase().split(/[,،;\/\s]+/).map(x => x.trim()).filter(x => x.length >= 2);
}

function scoreSkills(needed, have) {
  const need = tokens(needed);
  const hav = new Set(tokens(have));
  if (!need.length) return { score: 0, matched: [], missing: [] };
  const matched = [], missing = [];
  for (const n of need) {
    let hit = hav.has(n);
    if (!hit) { // substring tolerance for plurals/compounds (مهارة التصميم ~ تصميم)
      for (const hv of hav) { if (hv.includes(n) || n.includes(hv)) { hit = true; break; } }
    }
    (hit ? matched : missing).push(n);
  }
  return { score: matched.length / need.length, matched, missing };
}

function rankProfiles(opportunity, profiles) {
  return profiles
    .map(p => ({ profile: p, ...scoreSkills(opportunity.skills_needed, p.skills) }))
    .filter(x => x.score > 0 || !tokens(opportunity.skills_needed).length)
    .sort((a, b) => b.score - a.score || String(a.profile.updated_at).localeCompare(String(b.profile.updated_at)));
}

function rankOpportunities(profile, opportunities) {
  return opportunities
    .map(o => ({ opportunity: o, ...scoreSkills(o.skills_needed, profile.skills) }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score || String(b.opportunity.created_at).localeCompare(String(a.opportunity.created_at)));
}

module.exports = { tokens, scoreSkills, rankProfiles, rankOpportunities };
