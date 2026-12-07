const SKILL_PATTERNS: Record<string, RegExp[]> = {
  python: [/\bpython\b/i],
  java: [/\bjava\b/i],
  javascript: [/\bjavascript\b/i, /(?<!\.)\bjs\b/i],
  typescript: [/\btypescript\b/i, /\bts\b/i],
  'c++': [/(?<![a-z0-9])c\+\+(?![a-z0-9])/i],
  go: [/\bgolang\b/i, /\bgo\b/i],
  sql: [/\bsql\b/i],
  postgresql: [/\bpostgresql\b/i, /\bpostgres\b/i],
  mysql: [/\bmysql\b/i],
  mongodb: [/\bmongodb\b/i, /\bmongo\b/i],
  redis: [/\bredis\b/i],
  react: [/\breact(?:\.js)?\b/i],
  nextjs: [/\bnext\.?js\b/i],
  nestjs: [/\bnest\.?js\b/i],
  node: [/\bnode(?:\.js)?\b/i],
  fastapi: [/\bfastapi\b/i],
  prisma: [/\bprisma\b/i],
  tailwind: [/\btailwind(?:\s?css)?\b/i],
  docker: [/\bdocker\b/i],
  kubernetes: [/\bkubernetes\b/i, /\bk8s\b/i],
  aws: [/\baws\b/i, /\bamazon web services\b/i],
  gcp: [/\bgcp\b/i, /\bgoogle cloud\b/i],
  azure: [/\bazure\b/i],
  ml: [/\bmachine learning\b/i, /\bml\b/i],
  datastructures: [/\bdata\s?structures\b/i],
  algorithms: [/\balgorithms?\b/i],
  git: [/\bgit\b/i],
  rest: [/\brest(?:ful)?\b/i],
  graphql: [/\bgraphql\b/i],
  linux: [/\blinux\b/i],
};

export function extractSkillsLocally(text: string): string[] {
  const input = text || '';
  const found: string[] = [];
  for (const [skill, patterns] of Object.entries(SKILL_PATTERNS)) {
    if (patterns.some((pat) => pat.test(input))) {
      found.push(skill);
    }
  }
  return found.sort();
}

export function computeMatchScore(jdSkills: string[], resumeText: string) {
  const normalizedJd = Array.from(new Set(jdSkills));
  const resumeSkills = new Set(extractSkillsLocally(resumeText));
  const matchedSkills = normalizedJd.filter((s) => resumeSkills.has(s)).sort();
  const missingSkills = normalizedJd.filter((s) => !resumeSkills.has(s)).sort();
  const score = normalizedJd.length > 0 ? Math.round((matchedSkills.length / normalizedJd.length) * 100) : 0;
  return {
    score,
    jdSkills: normalizedJd,
    resumeSkills: Array.from(resumeSkills).sort(),
    matchedSkills,
    missingSkills,
  };
}
