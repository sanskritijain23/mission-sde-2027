/**
 * Maps raw Resume Center repository rows/records into the frontend-facing
 * shape. Kept in one place per domain so database normalization never
 * leaks into the API response shape — database design and API response
 * design are separate concerns (see resume.repository.js for the
 * normalized relations this reassembles).
 */

/**
 * `resumeVersion` (the display label of whichever version is currently
 * Active) and `lastUpdated` (an ISO timestamp, not a stale stored
 * string) are both derived here rather than read from stored columns —
 * see ResumeProfile in schema.prisma for why.
 */
export function toProfileResponse(profile, versions = []) {
  const activeVersion = versions.find((v) => v.status === 'Active') ?? null;

  if (!profile) {
    return {
      fullName: null,
      headline: null,
      email: null,
      phone: null,
      location: null,
      linkedinUrl: null,
      githubUrl: null,
      portfolioUrl: null,
      summary: null,
      resumeVersion: activeVersion?.version ?? null,
      lastUpdated: null,
    };
  }

  return {
    fullName: profile.fullName ?? null,
    headline: profile.headline ?? null,
    email: profile.email ?? null,
    phone: profile.phone ?? null,
    location: profile.location ?? null,
    linkedinUrl: profile.linkedinUrl ?? null,
    githubUrl: profile.githubUrl ?? null,
    portfolioUrl: profile.portfolioUrl ?? null,
    summary: profile.summary ?? null,
    resumeVersion: activeVersion?.version ?? null,
    lastUpdated: profile.updatedAt.toISOString(),
  };
}

export function toScoresResponse(score) {
  if (!score) {
    return { overall: 0, ats: 0, impact: 0, completeness: 0 };
  }
  return {
    overall: score.overall,
    ats: score.ats,
    impact: score.impact,
    completeness: score.completeness,
  };
}

export function toSectionResponse(row) {
  return {
    id: row.id,
    name: row.name,
    status: row.status,
    score: row.score,
    order: row.order,
  };
}

export function toSectionListResponse(rows) {
  return rows.map(toSectionResponse);
}

export function toSkillResponse(row) {
  return row.skill;
}

export function toSkillListResponse(rows) {
  return rows.map(toSkillResponse);
}

export function toImprovementResponse(row) {
  return {
    id: row.id,
    text: row.text,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toImprovementListResponse(rows) {
  return rows.map(toImprovementResponse);
}

export function toVersionResponse(row) {
  return {
    id: row.id,
    name: row.name,
    version: row.version,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toVersionListResponse(rows) {
  return rows.map(toVersionResponse);
}

/** GET /api/v1/resume response — composed view for the whole page. */
export function toResumeResponse({ profile, score, sections, skills, improvements, versions }) {
  return {
    profile: toProfileResponse(profile, versions),
    scores: toScoresResponse(score),
    sections: toSectionListResponse(sections),
    skills: toSkillListResponse(skills),
    improvements: toImprovementListResponse(improvements),
    versions: toVersionListResponse(versions),
  };
}
