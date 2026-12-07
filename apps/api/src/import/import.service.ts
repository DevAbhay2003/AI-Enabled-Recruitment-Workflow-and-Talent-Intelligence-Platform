import { BadRequestException, Injectable } from '@nestjs/common';
import { Stage } from '@prisma/client';
import { parse } from 'csv-parse/sync';
import { ApplicationsService } from '../applications/applications.service';

interface CsvRow {
  company?: string;
  roleTitle?: string;
  role?: string;
  url?: string;
  stage?: string;
  location?: string;
  source?: string;
  salaryNote?: string;
}

const VALID_STAGES = new Set<string>(Object.values(Stage));

@Injectable()
export class ImportService {
  constructor(private readonly applicationsService: ApplicationsService) {}

  async importCsv(userId: string, file: Express.Multer.File) {
    if (!file || !file.buffer) {
      throw new BadRequestException('CSV file is required');
    }

    const records = parse(file.buffer.toString('utf-8'), {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    }) as CsvRow[];

    let imported = 0;
    for (const row of records) {
      const roleTitle = (row.roleTitle || row.role || '').trim();
      if (!roleTitle) continue;

      const stageCandidate = (row.stage || 'SAVED').toUpperCase();
      const stage = VALID_STAGES.has(stageCandidate) ? (stageCandidate as Stage) : Stage.SAVED;

      await this.applicationsService.create(userId, {
        companyName: row.company?.trim() || undefined,
        roleTitle,
        url: row.url?.trim() || undefined,
        stage,
        location: row.location?.trim() || undefined,
        source: row.source?.trim() || 'CSV Import',
        salaryNote: row.salaryNote?.trim() || undefined,
      });
      imported += 1;
    }

    return { imported };
  }

  async quickAdd(
    userId: string,
    dto: {
      url?: string;
      jdText?: string;
      roleTitle?: string;
      companyName?: string;
      location?: string;
      source?: string;
    },
  ) {
    const parsed = this.extractFromTextAndUrl(dto.url || '', dto.jdText || '');

    const roleTitle = dto.roleTitle?.trim() || parsed.roleTitle || 'Software Engineer';
    const companyName = dto.companyName?.trim() || parsed.companyName || undefined;
    const location = dto.location?.trim() || parsed.location || undefined;
    const source = dto.source?.trim() || parsed.source || 'Quick Add';

    return this.applicationsService.create(userId, {
      roleTitle,
      companyName,
      location,
      source,
      url: dto.url?.trim() || undefined,
      jdText: dto.jdText || undefined,
      stage: Stage.SAVED,
    });
  }

  private extractFromTextAndUrl(url: string, jdText: string) {
    let roleTitle = '';
    let companyName = '';
    let location = '';
    let source = '';

    if (url) {
      if (url.includes('linkedin.com')) source = 'LinkedIn';
      else if (url.includes('greenhouse.io')) source = 'Greenhouse';
      else if (url.includes('lever.co')) source = 'Lever';
      else if (url.includes('workday')) source = 'Workday';

      try {
        const u = new URL(url);
        const hostParts = u.hostname.replace(/^www\./, '').split('.');
        if (hostParts.length >= 2 && !['linkedin', 'greenhouse', 'lever'].includes(hostParts[0])) {
          companyName = hostParts[0].charAt(0).toUpperCase() + hostParts[0].slice(1);
        }
        const pathSlug = u.pathname.split('/').filter(Boolean).pop() || '';
        if (!roleTitle && pathSlug && !/^\d+$/.test(pathSlug)) {
          roleTitle = pathSlug
            .replace(/[-_]+/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase())
            .slice(0, 80);
        }
      } catch {
        // ignore invalid url
      }
    }

    const lines = jdText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length > 0) {
      const titleMatch = jdText.match(/(?:role|position|title)\s*:\s*(.+)/i);
      if (titleMatch) {
        roleTitle = titleMatch[1].trim();
      } else if (!roleTitle || roleTitle.length < 4) {
        const atMatch = lines[0].match(/^(.+?)\s+(?:at|@|-)\s+(.+)$/i);
        if (atMatch) {
          roleTitle = atMatch[1].trim();
          companyName = companyName || atMatch[2].trim();
        } else {
          roleTitle = lines[0].slice(0, 80);
        }
      }

      const compMatch = jdText.match(/(?:company|organization)\s*:\s*(.+)/i);
      if (compMatch) {
        companyName = compMatch[1].trim();
      }

      const locMatch = jdText.match(/(?:location)\s*:\s*(.+)/i);
      if (locMatch) {
        location = locMatch[1].trim();
      } else if (/\bremote\b/i.test(jdText)) {
        location = 'Remote';
      }
    }

    return { roleTitle, companyName, location, source };
  }
}
