from fastapi.testclient import TestClient
from app import app

client = TestClient(app)


def test_health():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_extract_keywords():
    jd = (
        "We are looking for a Full Stack Engineer proficient in TypeScript, React, "
        "Next.js, Node.js, PostgreSQL, Docker, Kubernetes, AWS, and REST APIs."
    )
    res = client.post("/keywords", json={"text": jd})
    assert res.status_code == 200
    skills = res.json()["skills"]
    for expected in ["aws", "docker", "kubernetes", "nextjs", "node", "postgresql", "react", "rest", "typescript"]:
        assert expected in skills


def test_match_resume():
    jd = "Required: Python, FastAPI, PostgreSQL, Docker, AWS."
    resume = "Built APIs with Python, FastAPI, and Docker."
    res = client.post("/match", json={"jdText": jd, "resumeText": resume})
    assert res.status_code == 200
    body = res.json()
    assert body["score"] == 60
    assert body["matchedSkills"] == ["docker", "fastapi", "python"]
    assert body["missingSkills"] == ["aws", "postgresql"]
