import { createEvent, DateArray } from 'ics';

export function toICSDateArray(dateInput: Date | string): DateArray {
  const d = new Date(dateInput);
  return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes()];
}

export function buildTaskICS(params: {
  title: string;
  description?: string;
  dueAt: Date | string;
  url?: string | null;
}): string {
  const { error, value } = createEvent({
    start: toICSDateArray(params.dueAt),
    startInputType: 'utc',
    duration: { minutes: 30 },
    title: params.title,
    description: params.description || 'Job Tracker task reminder',
    url: params.url || undefined,
    status: 'CONFIRMED',
  });

  if (error || !value) {
    throw new Error(`Failed to generate ICS event: ${error?.message || 'unknown error'}`);
  }
  return value;
}
