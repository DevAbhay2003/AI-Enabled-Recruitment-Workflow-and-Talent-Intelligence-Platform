import { PrismaClient, Stage } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash('password123', 10);
  const user = await prisma.user.upsert({
    where: { email: 'demo@jobtracker.dev' },
    update: {},
    create: {
      email: 'demo@jobtracker.dev',
      name: 'Alex Rivera',
      password,
    },
  });

  const companies = await Promise.all([
    prisma.company.upsert({
      where: { name: 'Stripe' },
      update: {},
      create: { name: 'Stripe', website: 'https://stripe.com', location: 'San Francisco, CA' },
    }),
    prisma.company.upsert({
      where: { name: 'Vercel' },
      update: {},
      create: { name: 'Vercel', website: 'https://vercel.com', location: 'Remote' },
    }),
    prisma.company.upsert({
      where: { name: 'Datadog' },
      update: {},
      create: { name: 'Datadog', website: 'https://datadoghq.com', location: 'New York, NY' },
    }),
    prisma.company.upsert({
      where: { name: 'Linear' },
      update: {},
      create: { name: 'Linear', website: 'https://linear.app', location: 'Remote' },
    }),
  ]);

  await prisma.contact.createMany({
    data: [
      {
        userId: user.id,
        companyId: companies[0].id,
        name: 'Maya Chen',
        email: 'maya.chen@stripe.com',
        title: 'Technical Recruiter',
        notes: 'Reached out via LinkedIn after backend referral.',
      },
      {
        userId: user.id,
        companyId: companies[1].id,
        name: 'Jordan Patel',
        email: 'jordan@vercel.com',
        title: 'Engineering Manager',
        notes: 'Met at Next.js Conf.',
      },
    ],
    skipDuplicates: true,
  });

  const existingApps = await prisma.application.count({ where: { userId: user.id } });
  if (existingApps === 0) {
    const app1 = await prisma.application.create({
      data: {
        userId: user.id,
        companyId: companies[0].id,
        roleTitle: 'Backend Software Engineer',
        location: 'San Francisco, CA',
        source: 'Referral',
        url: 'https://stripe.com/jobs/backend-swe',
        salaryNote: '$165k - $195k',
        stage: Stage.TECH,
        statusNote: 'Passed OA & Recruiter screen; technical round next week.',
        jdText:
          'Looking for a Backend Engineer experienced with TypeScript, Node.js, PostgreSQL, Redis, Docker, and distributed REST APIs.',
        skills: ['docker', 'node', 'postgresql', 'redis', 'rest', 'typescript'],
        tags: ['backend', 'fintech', 'priority'],
        tasks: {
          create: [
            {
              title: 'Review Stripe system design & idempotency keys',
              dueAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
            },
          ],
        },
        notes: {
          create: [
            { content: 'Recruiter screen went great. Focus on API reliability & Postgres indexing.' },
          ],
        },
      },
    });

    await prisma.application.createMany({
      data: [
        {
          userId: user.id,
          companyId: companies[1].id,
          roleTitle: 'Full Stack Product Engineer',
          location: 'Remote',
          source: 'Careers Page',
          url: 'https://vercel.com/careers',
          salaryNote: '$170k',
          stage: Stage.HM,
          statusNote: 'Hiring Manager chat scheduled.',
          jdText: 'Build developer workflows with Next.js, React, TypeScript, Tailwind CSS, and PostgreSQL.',
          skills: ['nextjs', 'postgresql', 'react', 'tailwind', 'typescript'],
          tags: ['fullstack', 'dx'],
        },
        {
          userId: user.id,
          companyId: companies[2].id,
          roleTitle: 'Platform Engineer (New Grad)',
          location: 'New York, NY',
          source: 'LinkedIn',
          stage: Stage.OA,
          statusNote: 'HackerRank OA link received.',
          jdText: 'Python, Go, Kubernetes, Docker, AWS, Linux.',
          skills: ['aws', 'docker', 'go', 'kubernetes', 'linux', 'python'],
          tags: ['platform', 'cloud'],
        },
        {
          userId: user.id,
          companyId: companies[3].id,
          roleTitle: 'Software Engineer, Sync Engine',
          location: 'Remote',
          source: 'Company Site',
          stage: Stage.SAVED,
          statusNote: 'Tailoring resume before submitting.',
          jdText: 'TypeScript, React, GraphQL, SQL, Algorithms.',
          skills: ['algorithms', 'graphql', 'react', 'sql', 'typescript'],
          tags: ['frontend', 'systems'],
        },
      ],
    });

    console.log('Seeded demo user and applications:', app1.id);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
