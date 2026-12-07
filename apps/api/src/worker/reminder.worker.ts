import { Logger } from '@nestjs/common';
import { Worker } from 'bullmq';
import * as fs from 'fs';
import * as path from 'path';
import { buildTaskICS } from '../common/ics.util';

const logger = new Logger('ReminderWorker');

export interface ReminderJobData {
  userId: string;
  taskId: string;
  title: string;
  dueAt: string;
  roleTitle?: string;
  companyName?: string;
}

export function startReminderWorker() {
  const outDir = path.resolve(process.env.REMINDER_ICS_DIR || './uploads/reminders');
  fs.mkdirSync(outDir, { recursive: true });

  const worker = new Worker<ReminderJobData>(
    'reminders',
    async (job) => {
      const { taskId, title, dueAt, roleTitle, companyName } = job.data;
      const summary = companyName ? `${title} (${roleTitle} @ ${companyName})` : title;
      const icsContent = buildTaskICS({
        title: `Reminder: ${summary}`,
        description: `Upcoming job tracker task due at ${dueAt}`,
        dueAt,
      });

      const filePath = path.join(outDir, `reminder-${taskId}.ics`);
      fs.writeFileSync(filePath, icsContent, 'utf-8');
      logger.log(`Generated ICS reminder for task ${taskId} -> ${filePath}`);
      return { filePath };
    },
    {
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: Number(process.env.REDIS_PORT || 6379),
      },
    },
  );

  worker.on('failed', (job, err) => {
    logger.error(`Reminder job ${job?.id} failed: ${err.message}`);
  });

  return worker;
}

if (require.main === module) {
  startReminderWorker();
  logger.log('Reminder worker started and listening on queue "reminders"...');
}
