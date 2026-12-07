# Job Application Tracker Portal

Full-stack portal to track job applications, stages (`SAVED -> APPLIED -> OA -> SCREEN -> TECH -> HM -> OFFER -> ACCEPTED`), tasks & ICS reminders, contacts, resumes/cover letters per application, notes, CSV import, quick-add URL/JD auto-fill, analytics, and smart JD keyword extraction.

## Repository Layout

- `apps/web` — Next.js + Tailwind CSS + Recharts + PWA frontend (port `3000`)
- `apps/api` — NestJS + Prisma + PostgreSQL + BullMQ/Redis + S3/Local storage REST API (port `3001`)
- `apps/nlp` — FastAPI microservice for JD keyword extraction & resume match scoring (port `8000`)
- `infra` — `docker-compose.yml` (PostgreSQL, Redis, MinIO, NLP, API, Web) and seed helpers

## Quick Start (Docker Compose)

```bash
cd infra
docker compose up --build
```

Run Prisma migrations and seed demo data:

```bash
docker compose exec api npx prisma db push
docker compose exec api npm run prisma:seed
```

## Local Development

1. Copy `.env.example` to `.env` in the root and `apps/api/.env`.
2. Install dependencies:
   ```bash
   npm --prefix apps/api install
   npm --prefix apps/web install
   pip install -r apps/nlp/requirements.txt
   ```
3. Generate Prisma client & run tests:
   ```bash
   npm run prisma:generate
   npm run test:api
   npm run test:nlp
   ```
4. Start services:
   ```bash
   npm run dev:nlp
   npm run dev:api
   npm run dev:web
   ```
