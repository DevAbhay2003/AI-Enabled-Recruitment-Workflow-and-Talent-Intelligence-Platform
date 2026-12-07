import re
from typing import List, Optional
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(title="Job Tracker NLP Service", version="1.0.0")

# Canonical skill name -> list of regex patterns
SKILL_PATTERNS = {
    "python": [r"\bpython\b"],
    "java": [r"\bjava\b"],
    "javascript": [r"\bjavascript\b", r"(?<!\.)\bjs\b"],
    "typescript": [r"\btypescript\b", r"\bts\b"],
    "c++": [r"(?<![a-z0-9])c\+\+(?![a-z0-9])"],
    "c#": [r"(?<![a-z0-9])c#(?![a-z0-9])"],
    "go": [r"\bgolang\b", r"\bgo\b"],
    "sql": [r"\bsql\b"],
    "postgresql": [r"\bpostgresql\b", r"\bpostgres\b"],
    "mysql": [r"\bmysql\b"],
    "mongodb": [r"\bmongodb\b", r"\bmongo\b"],
    "redis": [r"\bredis\b"],
    "react": [r"\breact(?:\.js)?\b"],
    "nextjs": [r"\bnext\.?js\b"],
    "nestjs": [r"\bnest\.?js\b"],
    "node": [r"\bnode(?:\.js)?\b"],
    "express": [r"\bexpress(?:\.js)?\b"],
    "fastapi": [r"\bfastapi\b"],
    "django": [r"\bdjango\b"],
    "prisma": [r"\bprisma\b"],
    "tailwind": [r"\btailwind(?:\s?css)?\b"],
    "docker": [r"\bdocker\b"],
    "kubernetes": [r"\bkubernetes\b", r"\bk8s\b"],
    "aws": [r"\baws\b", r"\bamazon web services\b"],
    "gcp": [r"\bgcp\b", r"\bgoogle cloud\b"],
    "azure": [r"\bazure\b"],
    "ml": [r"\bmachine learning\b", r"\bml\b"],
    "datastructures": [r"\bdata\s?structures\b"],
    "algorithms": [r"\balgorithms?\b"],
    "git": [r"\bgit\b"],
    "rest": [r"\brest(?:ful)?\b"],
    "graphql": [r"\bgraphql\b"],
    "ci/cd": [r"\bci/cd\b", r"\bcicd\b"],
    "linux": [r"\blinux\b"],
    "microservices": [r"\bmicroservices?\b"],
    "terraform": [r"\bterraform\b"],
    "playwright": [r"\bplaywright\b"],
    "jest": [r"\bjest\b"],
}


class KeywordsRequest(BaseModel):
    text: str = ""


class MatchRequest(BaseModel):
    jdText: str = ""
    resumeText: str = ""
    jdSkills: Optional[List[str]] = None


def extract_skills_from_text(text: str) -> List[str]:
    lowered = (text or "").lower()
    found: List[str] = []
    for canonical, patterns in SKILL_PATTERNS.items():
        if any(re.search(pat, lowered) for pat in patterns):
            found.append(canonical)
    return sorted(found)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/keywords")
def keywords(jd: KeywordsRequest):
    return {"skills": extract_skills_from_text(jd.text)}


@app.post("/match")
def match_resume(payload: MatchRequest):
    jd_skills = sorted(set(payload.jdSkills)) if payload.jdSkills else extract_skills_from_text(payload.jdText)
    resume_skills = set(extract_skills_from_text(payload.resumeText))
    matched = sorted([s for s in jd_skills if s in resume_skills])
    missing = sorted([s for s in jd_skills if s not in resume_skills])
    score = round((len(matched) / len(jd_skills)) * 100) if jd_skills else 0
    return {
        "score": score,
        "jdSkills": jd_skills,
        "resumeSkills": sorted(resume_skills),
        "matchedSkills": matched,
        "missingSkills": missing,
    }
