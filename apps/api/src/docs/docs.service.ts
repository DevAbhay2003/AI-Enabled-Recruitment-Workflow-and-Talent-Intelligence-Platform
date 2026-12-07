import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import * as fs from 'fs';
import * as path from 'path';
import { PrismaService } from '../prisma/prisma.service';

const ALLOWED_KINDS = new Set(['resume', 'cover', 'portfolio', 'other']);
const ALLOWED_MIME = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'text/markdown',
]);
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB

@Injectable()
export class DocsService {
  private readonly s3Client: S3Client | null = null;
  private readonly bucket = process.env.S3_BUCKET || 'jobtracker-docs';
  private readonly uploadDir = path.resolve(process.env.UPLOAD_DIR || './uploads');

  constructor(private readonly prisma: PrismaService) {
    if (process.env.STORAGE_MODE === 's3') {
      this.s3Client = new S3Client({
        region: process.env.S3_REGION || 'us-east-1',
        endpoint: process.env.S3_ENDPOINT || 'http://localhost:9000',
        forcePathStyle: true,
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY || 'minioadmin',
          secretAccessKey: process.env.S3_SECRET_KEY || 'minioadmin',
        },
      });
    } else if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  private async ensureBucket() {
    if (!this.s3Client) return;
    try {
      await this.s3Client.send(new HeadBucketCommand({ Bucket: this.bucket }));
    } catch {
      await this.s3Client.send(new CreateBucketCommand({ Bucket: this.bucket }));
    }
  }

  async list(userId: string, applicationId?: string) {
    return this.prisma.document.findMany({
      where: {
        application: { userId },
        ...(applicationId ? { applicationId } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async upload(
    userId: string,
    applicationId: string,
    kind: string,
    file: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('File is required');
    if (file.size > MAX_FILE_BYTES) {
      throw new BadRequestException('File exceeds 5MB limit');
    }
    if (!ALLOWED_MIME.has(file.mimetype)) {
      throw new BadRequestException('Unsupported file type. Upload PDF, DOC, DOCX, TXT, or MD.');
    }
    const normalizedKind = ALLOWED_KINDS.has(kind) ? kind : 'other';

    const app = await this.prisma.application.findFirst({
      where: { id: applicationId, userId },
    });
    if (!app) throw new NotFoundException('Application not found');

    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageKey = `${userId}/${applicationId}/${Date.now()}-${safeName}`;

    if (this.s3Client) {
      await this.ensureBucket();
      await this.s3Client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: storageKey,
          Body: file.buffer,
          ContentType: file.mimetype,
        }),
      );
    } else {
      const targetPath = path.join(this.uploadDir, storageKey);
      fs.mkdirSync(path.dirname(targetPath), { recursive: true });
      fs.writeFileSync(targetPath, file.buffer);
    }

    return this.prisma.document.create({
      data: {
        applicationId,
        kind: normalizedKind,
        filename: file.originalname,
        url: storageKey,
      },
    });
  }

  async getDownloadInfo(userId: string, id: string) {
    const doc = await this.prisma.document.findFirst({
      where: { id, application: { userId } },
    });
    if (!doc) throw new NotFoundException('Document not found');

    if (this.s3Client) {
      const signedUrl = await getSignedUrl(
        this.s3Client,
        new GetObjectCommand({ Bucket: this.bucket, Key: doc.url }),
        { expiresIn: 300 },
      );
      return { mode: 's3' as const, signedUrl, filename: doc.filename };
    }

    const filePath = path.join(this.uploadDir, doc.url);
    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('Stored file not found');
    }
    return { mode: 'local' as const, filePath, filename: doc.filename };
  }

  async remove(userId: string, id: string) {
    const doc = await this.prisma.document.findFirst({
      where: { id, application: { userId } },
    });
    if (!doc) throw new NotFoundException('Document not found');

    if (this.s3Client) {
      try {
        await this.s3Client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: doc.url }));
      } catch {
        // ignore missing remote object
      }
    } else {
      const filePath = path.join(this.uploadDir, doc.url);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }

    await this.prisma.document.delete({ where: { id } });
    return { deleted: true, id };
  }
}
