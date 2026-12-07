import { Injectable } from '@nestjs/common';
import { Stage } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const FUNNEL_STAGES: Stage[] = [
  Stage.SAVED,
  Stage.APPLIED,
  Stage.OA,
  Stage.SCREEN,
  Stage.TECH,
  Stage.HM,
  Stage.OFFER,
  Stage.ACCEPTED,
  Stage.REJECT,
  Stage.WITHDRAWN,
];

const RESPONSE_STAGES = new Set<Stage>([
  Stage.OA,
  Stage.SCREEN,
  Stage.TECH,
  Stage.HM,
  Stage.OFFER,
  Stage.ACCEPTED,
]);

const OFFER_STAGES = new Set<Stage>([Stage.OFFER, Stage.ACCEPTED]);

function getWeekStartISO(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay();
  const diff = d.getUTCDate() - day + (day === 0 ? -6 : 1);
  d.setUTCDate(diff);
  return d.toISOString().slice(0, 10);
}

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(userId: string) {
    const apps = await this.prisma.application.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });

    const funnel = Object.fromEntries(
      FUNNEL_STAGES.map((stage) => [stage, apps.filter((a) => a.stage === stage).length]),
    );

    const submitted = apps.filter((a) => a.stage !== Stage.SAVED);
    const responded = submitted.filter((a) => RESPONSE_STAGES.has(a.stage));
    const offers = submitted.filter((a) => OFFER_STAGES.has(a.stage));

    const responseRate = submitted.length > 0 ? Math.round((responded.length / submitted.length) * 100) : 0;
    const offerRate = submitted.length > 0 ? Math.round((offers.length / submitted.length) * 100) : 0;

    const weekCounts = new Map<string, number>();
    for (const app of apps) {
      const weekKey = getWeekStartISO(new Date(app.createdAt));
      weekCounts.set(weekKey, (weekCounts.get(weekKey) || 0) + 1);
    }

    const perWeek = Array.from(weekCounts.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-8)
      .map(([week, cnt]) => ({ week, cnt }));

    const activePipeline = apps.filter(
      (a) => a.stage !== Stage.REJECT && a.stage !== Stage.WITHDRAWN && a.stage !== Stage.ACCEPTED,
    ).length;

    return {
      totalApplications: apps.length,
      activePipeline,
      responseRate,
      offerRate,
      funnel,
      perWeek,
    };
  }
}
