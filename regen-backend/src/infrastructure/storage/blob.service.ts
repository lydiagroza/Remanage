import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { extname } from 'path';
import {
  AppError,
  ErrorOr,
  ErrorType,
  Result,
} from 'src/common/config/result-pattern.config';
import { ENV } from 'src/common/config/env.config';

@Injectable()
export class BlobService {
  private readonly logger = new Logger(BlobService.name);
  private readonly bucketName = ENV.R2_BUCKET_NAME;
  private readonly publicBaseUrl = ENV.R2_PUBLIC_BASE_URL;
  private readonly client: S3Client | null;

  constructor() {
    if (
      !ENV.R2_ACCOUNT_ID ||
      !ENV.R2_ACCESS_KEY_ID ||
      !ENV.R2_SECRET_ACCESS_KEY ||
      !ENV.R2_BUCKET_NAME
    ) {
      this.client = null;
      return;
    }

    this.client = new S3Client({
      region: 'auto',
      endpoint: `https://${ENV.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: ENV.R2_ACCESS_KEY_ID,
        secretAccessKey: ENV.R2_SECRET_ACCESS_KEY,
      },
    });
  }

  async uploadReceiptFile(file: Express.Multer.File): Promise<ErrorOr<string>> {
    if (!this.client || !this.bucketName) {
      this.logger.error('Cloudflare R2 is not configured');
      return Result.fail(
        new AppError('Cloudflare R2 is not configured', ErrorType.Unexpected),
      );
    }

    try {
      const extension = extname(file.originalname);
      const key = `receipts/${randomUUID()}${extension}`;

      await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucketName,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
        }),
      );

      this.logger.log(`Uploaded receipt file to R2 with key=${key}`);
      return Result.ok(this.buildFileUrl(key));
    } catch (error) {
      this.logger.error('Failed to upload receipt file to R2', error);
      return Result.fail(
        new AppError('Failed to upload receipt file', ErrorType.Unexpected),
      );
    }
  }

  async uploadAvatarFile(file: Express.Multer.File): Promise<ErrorOr<string>> {
    if (!this.client || !this.bucketName) {
      this.logger.error('Cloudflare R2 is not configured');
      return Result.fail(
        new AppError('Cloudflare R2 is not configured', ErrorType.Unexpected),
      );
    }

    try {
      const extension = extname(file.originalname);
      const key = `avatars/${randomUUID()}${extension}`;

      await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucketName,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
        }),
      );

      this.logger.log(`Uploaded avatar file to R2 with key=${key}`);
      return Result.ok(this.buildPublicFileUrl(key));
    } catch (error) {
      this.logger.error('Failed to upload avatar file to R2', error);
      return Result.fail(
        new AppError('Failed to upload avatar file', ErrorType.Unexpected),
      );
    }
  }

  async downloadFileFromUrl(
    fileUrl: string,
  ): Promise<
    ErrorOr<{
      data: Buffer;
      contentType: string;
      contentLength: number;
      fileName: string;
    }>
  > {
    try {
      const dataUrlResult = this.tryDecodeDataUrl(fileUrl);
      if (dataUrlResult) {
        return Result.ok(dataUrlResult);
      }

      const r2Key = this.extractR2ObjectKey(fileUrl);
      if (this.client && this.bucketName && r2Key) {
        const object = await this.client.send(
          new GetObjectCommand({
            Bucket: this.bucketName,
            Key: r2Key,
          }),
        );

        if (!object.Body) {
          this.logger.error(`R2 object has empty body for key=${r2Key}`);
          return Result.fail(
            new AppError('Failed to retrieve receipt blob', ErrorType.Unexpected),
          );
        }

        const bytes = await object.Body.transformToByteArray();
        const data = Buffer.from(bytes);
        const contentType = object.ContentType ?? 'application/octet-stream';
        const contentLength = data.length;
        const fileName = this.extractFileName(fileUrl);

        return Result.ok({
          data,
          contentType,
          contentLength,
          fileName,
        });
      }

      const response = await fetch(fileUrl);
      if (!response.ok) {
        this.logger.error(
          `Failed to download file. status=${response.status} url=${fileUrl}`,
        );
        return Result.fail(
          new AppError('Failed to retrieve receipt blob', ErrorType.Unexpected),
        );
      }

      const arrayBuffer = await response.arrayBuffer();
      const data = Buffer.from(arrayBuffer);
      const contentType =
        response.headers.get('content-type') ?? 'application/octet-stream';
      const contentLength = data.length;
      const fileName = this.extractFileName(fileUrl);

      return Result.ok({
        data,
        contentType,
        contentLength,
        fileName,
      });
    } catch (error) {
      this.logger.error('Failed to download file from URL', error);
      return Result.fail(
        new AppError('Failed to retrieve receipt blob', ErrorType.Unexpected),
      );
    }
  }

  private buildFileUrl(key: string): string {
    return `https://${ENV.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${this.bucketName}/${key}`;
  }

  private buildPublicFileUrl(key: string): string {
    if (this.publicBaseUrl) {
      return `${this.publicBaseUrl.replace(/\/$/, '')}/${key}`;
    }

    return this.buildFileUrl(key);
  }

  private extractFileName(fileUrl: string): string {
    try {
      const url = new URL(fileUrl);
      const pathName = url.pathname || '';
      const fileName = pathName.split('/').pop();
      return fileName && fileName.trim().length > 0
        ? fileName
        : 'receipt-blob.bin';
    } catch {
      return 'receipt-blob.bin';
    }
  }

  private extractR2ObjectKey(fileUrl: string): string | null {
    try {
      const url = new URL(fileUrl);
      const pathParts = url.pathname.split('/').filter(Boolean);
      if (pathParts.length === 0) {
        return null;
      }

      const isStorageHost = /\.r2\.cloudflarestorage\.com$/i.test(url.hostname);
      if (isStorageHost) {
        if (pathParts[0] === this.bucketName) {
          return pathParts.slice(1).join('/');
        }
        return pathParts.join('/');
      }

      if (this.publicBaseUrl) {
        const normalizedPublicBase = this.publicBaseUrl.replace(/\/$/, '');
        if (fileUrl.startsWith(normalizedPublicBase)) {
          return pathParts.join('/');
        }
      }

      return null;
    } catch {
      return null;
    }
  }

  private tryDecodeDataUrl(fileUrl: string):
    | {
        data: Buffer;
        contentType: string;
        contentLength: number;
        fileName: string;
      }
    | null {
    if (!fileUrl.startsWith('data:')) {
      return null;
    }

    const commaIndex = fileUrl.indexOf(',');
    if (commaIndex < 0) {
      return null;
    }

    const meta = fileUrl.slice(5, commaIndex);
    const payload = fileUrl.slice(commaIndex + 1);
    const isBase64 = meta.endsWith(';base64');
    const contentType = (isBase64 ? meta.slice(0, -7) : meta) || 'application/octet-stream';
    const data = isBase64
      ? Buffer.from(payload, 'base64')
      : Buffer.from(decodeURIComponent(payload), 'utf8');

    return {
      data,
      contentType,
      contentLength: data.length,
      fileName: 'receipt-blob.bin',
    };
  }
}
