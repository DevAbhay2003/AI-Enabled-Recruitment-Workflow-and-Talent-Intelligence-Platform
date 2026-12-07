import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Stage } from '@prisma/client';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from './app.module';
import { PrismaService } from './prisma/prisma.service';

/**
 * Lightweight in-memory Prisma mock implementing the model operations
 * used across Auth, Applications, Companies, Contacts, Tasks, Notes, and Reports.
 */
function createInMemoryPrisma() {
  let idSeq = 1;
  const nextId = (prefix: string) => `${prefix}_${idSeq++}`;

  const users: any[] = [];
  const companies: any[] = [];
  const contacts: any[] = [];
  const applications: any[] = [];
  const tasks: any[] = [];
  const docs: any[] = [];
  const notes: any[] = [];

  const matchAppWhere = (a: any, where: any) => {
    if (!where) return true;
    if (where.id && a.id !== where.id) return false;
    if (where.userId && a.userId !== where.userId) return false;
    if (where.stage && a.stage !== where.stage) return false;
    if (where.tags?.has && !(a.tags || []).includes(where.tags.has)) return false;
    if (where.OR) {
      const q = (where.OR[0]?.roleTitle?.contains || '').toLowerCase();
      const comp = companies.find((c) => c.id === a.companyId);
      const hit =
        a.roleTitle.toLowerCase().includes(q) ||
        (a.location || '').toLowerCase().includes(q) ||
        (comp?.name || '').toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  };

  return {
    $connect: async () => {},
    $disconnect: async () => {},
    user: {
      findUnique: async ({ where }: any) =>
        users.find((u) => (where.email ? u.email === where.email : u.id === where.id)) || null,
      create: async ({ data, select }: any) => {
        const u = { id: nextId('usr'), createdAt: new Date(), ...data };
        users.push(u);
        if (select) {
          const out: any = {};
          for (const k of Object.keys(select)) if (select[k]) out[k] = u[k];
          return out;
        }
        return u;
      },
    },
    company: {
      findMany: async () =>
        companies.map((c) => ({
          ...c,
          _count: {
            roles: applications.filter((a) => a.companyId === c.id).length,
            contacts: contacts.filter((ct) => ct.companyId === c.id).length,
          },
        })),
      upsert: async ({ where, update, create }: any) => {
        let comp = companies.find((c) => c.name === where.name);
        if (comp) {
          Object.assign(comp, update);
          return comp;
        }
        comp = { id: nextId('cmp'), website: null, location: null, notes: null, ...create };
        companies.push(comp);
        return comp;
      },
    },
    contact: {
      findMany: async ({ where }: any) =>
        contacts
          .filter((c) => c.userId === where.userId)
          .map((c) => ({ ...c, company: companies.find((co) => co.id === c.companyId) || null })),
      findFirst: async ({ where }: any) =>
        contacts.find((c) => c.id === where.id && c.userId === where.userId) || null,
      create: async ({ data }: any) => {
        const ct = { id: nextId('cnt'), ...data };
        contacts.push(ct);
        return { ...ct, company: companies.find((co) => co.id === ct.companyId) || null };
      },
      update: async ({ where, data }: any) => {
        const ct = contacts.find((c) => c.id === where.id);
        Object.assign(ct, data);
        return { ...ct, company: companies.find((co) => co.id === ct.companyId) || null };
      },
      delete: async ({ where }: any) => {
        const idx = contacts.findIndex((c) => c.id === where.id);
        if (idx >= 0) contacts.splice(idx, 1);
      },
    },
    application: {
      findMany: async ({ where }: any) =>
        applications
          .filter((a) => matchAppWhere(a, where))
          .map((a) => ({
            ...a,
            company: companies.find((c) => c.id === a.companyId) || null,
            _count: {
              tasks: tasks.filter((t) => t.applicationId === a.id).length,
              docs: docs.filter((d) => d.applicationId === a.id).length,
              notes: notes.filter((n) => n.applicationId === a.id).length,
            },
          })),
      findFirst: async ({ where, include }: any) => {
        const a = applications.find((x) => x.id === where.id && x.userId === where.userId);
        if (!a) return null;
        if (!include) return a;
        const company = companies.find((c) => c.id === a.companyId) || null;
        return {
          ...a,
          company: company
            ? { ...company, contacts: contacts.filter((c) => c.companyId === company.id) }
            : null,
          tasks: tasks.filter((t) => t.applicationId === a.id),
          docs: docs.filter((d) => d.applicationId === a.id),
          notes: notes.filter((n) => n.applicationId === a.id),
        };
      },
      create: async ({ data }: any) => {
        const a = {
          id: nextId('app'),
          createdAt: new Date(),
          updatedAt: new Date(),
          skills: [],
          tags: [],
          ...data,
        };
        applications.push(a);
        return { ...a, company: companies.find((c) => c.id === a.companyId) || null };
      },
      update: async ({ where, data }: any) => {
        const a = applications.find((x) => x.id === where.id);
        Object.assign(a, data, { updatedAt: new Date() });
        return { ...a, company: companies.find((c) => c.id === a.companyId) || null };
      },
      delete: async ({ where }: any) => {
        const idx = applications.findIndex((x) => x.id === where.id);
        if (idx >= 0) applications.splice(idx, 1);
      },
    },
    task: {
      findMany: async ({ where }: any) =>
        tasks.filter((t) => {
          const app = applications.find((a) => a.id === t.applicationId);
          return app?.userId === where.application.userId;
        }),
      findFirst: async ({ where }: any) => {
        const t = tasks.find((x) => x.id === where.id);
        if (!t) return null;
        const app = applications.find((a) => a.id === t.applicationId);
        if (!app || app.userId !== where.application.userId) return null;
        return {
          ...t,
          application: { ...app, company: companies.find((c) => c.id === app.companyId) || null },
        };
      },
      create: async ({ data }: any) => {
        const t = { id: nextId('tsk'), done: false, createdAt: new Date(), ...data };
        tasks.push(t);
        return t;
      },
      update: async ({ where, data }: any) => {
        const t = tasks.find((x) => x.id === where.id);
        Object.assign(t, data);
        return t;
      },
      delete: async ({ where }: any) => {
        const idx = tasks.findIndex((x) => x.id === where.id);
        if (idx >= 0) tasks.splice(idx, 1);
      },
    },
    note: {
      findMany: async ({ where }: any) => notes.filter((n) => n.applicationId === where.applicationId),
      findFirst: async ({ where }: any) => {
        const n = notes.find((x) => x.id === where.id);
        if (!n) return null;
        const app = applications.find((a) => a.id === n.applicationId);
        return app?.userId === where.application.userId ? n : null;
      },
      create: async ({ data }: any) => {
        const n = { id: nextId('not'), createdAt: new Date(), ...data };
        notes.push(n);
        return n;
      },
      delete: async ({ where }: any) => {
        const idx = notes.findIndex((x) => x.id === where.id);
        if (idx >= 0) notes.splice(idx, 1);
      },
    },
    document: {
      findMany: async () => docs,
      findFirst: async ({ where }: any) => docs.find((d) => d.id === where.id) || null,
      create: async ({ data }: any) => {
        const d = { id: nextId('doc'), createdAt: new Date(), ...data };
        docs.push(d);
        return d;
      },
      delete: async ({ where }: any) => {
        const idx = docs.findIndex((x) => x.id === where.id);
        if (idx >= 0) docs.splice(idx, 1);
      },
    },
  };
}

describe('Job Tracker API (Integration)', () => {
  let app: INestApplication;
  let token = '';
  let appId = '';
  let taskId = '';

  beforeAll(async () => {
    process.env.SKIP_DB_CONNECT = 'true';
    process.env.ENABLE_BULLMQ = 'false';
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(createInMemoryPrisma())
      .compile();

    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers a user and rejects unauthenticated requests', async () => {
    await request(app.getHttpServer()).get('/applications').expect(401);

    const res = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'student@uni.edu', password: 'password123', name: 'Student' })
      .expect(201);

    expect(res.body.accessToken).toBeDefined();
    token = res.body.accessToken;
  });

  it('creates an application, updates stage, extracts skills, and computes resume match', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({
        roleTitle: 'Backend Engineer',
        companyName: 'Acme Corp',
        location: 'Remote',
        jdText: 'Need TypeScript, Node.js, PostgreSQL, Docker, and Redis experience.',
      })
      .expect(201);

    appId = createRes.body.id;
    expect(createRes.body.stage).toBe(Stage.SAVED);
    expect(createRes.body.skills).toEqual(
      expect.arrayContaining(['docker', 'node', 'postgresql', 'redis', 'typescript']),
    );

    const stageRes = await request(app.getHttpServer())
      .patch(`/applications/${appId}/stage`)
      .set('Authorization', `Bearer ${token}`)
      .send({ stage: Stage.OA, note: 'OA invite received' })
      .expect(200);
    expect(stageRes.body.stage).toBe(Stage.OA);

    const matchRes = await request(app.getHttpServer())
      .post(`/applications/${appId}/match`)
      .set('Authorization', `Bearer ${token}`)
      .send({ resumeText: 'Built microservices with TypeScript, Node.js, and Docker.' })
      .expect(201);
    expect(matchRes.body.score).toBe(60);
    expect(matchRes.body.missingSkills).toEqual(['postgresql', 'redis']);
  });

  it('creates a task and exports an ICS calendar file', async () => {
    const due = new Date(Date.now() + 3600_000).toISOString();
    const taskRes = await request(app.getHttpServer())
      .post('/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ applicationId: appId, title: 'Complete OA', dueAt: due })
      .expect(201);

    taskId = taskRes.body.id;

    const icsRes = await request(app.getHttpServer())
      .get(`/tasks/${taskId}/ics`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(icsRes.text).toContain('BEGIN:VCALENDAR');
    expect(icsRes.text).toContain('Complete OA');
  });

  it('supports CSV import, quick-add, contacts, and reports summary', async () => {
    const csvContent =
      'company,roleTitle,url,stage,location,source\n' +
      'Stripe,SWE Intern,https://stripe.com/jobs/1,APPLIED,San Francisco,LinkedIn\n' +
      'Linear,Product Engineer,https://linear.app/jobs,SAVED,Remote,Careers\n';

    const csvRes = await request(app.getHttpServer())
      .post('/import/csv')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.from(csvContent, 'utf-8'), 'jobs.csv')
      .expect(201);
    expect(csvRes.body.imported).toBe(2);

    const quickRes = await request(app.getHttpServer())
      .post('/import/quick-add')
      .set('Authorization', `Bearer ${token}`)
      .send({
        url: 'https://vercel.com/careers/frontend-engineer',
        jdText: 'Frontend Engineer at Vercel\nLocation: Remote\nReact, Next.js, TypeScript',
      })
      .expect(201);
    expect(quickRes.body.skills).toEqual(expect.arrayContaining(['nextjs', 'react', 'typescript']));

    await request(app.getHttpServer())
      .post('/contacts')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Recruiter Jane', companyName: 'Stripe', email: 'jane@stripe.com' })
      .expect(201);

    const reportRes = await request(app.getHttpServer())
      .get('/reports/summary')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(reportRes.body.totalApplications).toBe(4);
    expect(reportRes.body.funnel.OA).toBe(1);
    expect(reportRes.body.funnel.APPLIED).toBe(1);
    expect(reportRes.body.perWeek.length).toBeGreaterThanOrEqual(1);
  });
});
