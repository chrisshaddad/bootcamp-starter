import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  NotFound,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

// Long enough to start a download, short enough that a leaked link soon expires
const DOWNLOAD_URL_TTL_SECONDS = 5 * 60;

// The SDK has no response deadline by default: without one, an endpoint that
// accepts connections but never answers would stop the API from starting
const BUCKET_SETUP_TIMEOUT_MS = 5_000;

/**
 * Reads and writes objects in an S3-compatible bucket (RustFS locally, see
 * docker-compose.yml). Store the object key in the database, never a URL, and
 * create a fresh presigned URL each time someone needs to download.
 */
@Injectable()
export class StorageService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(StorageService.name);
  private readonly bucket = process.env.S3_BUCKET;
  private readonly client = new S3Client({
    endpoint: process.env.S3_ENDPOINT,
    region: process.env.S3_REGION,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
    },
    // RustFS only routes path-style URLs (endpoint/bucket/key) unless it is
    // configured with server domains. AWS S3 accepts them too.
    forcePathStyle: true,
  });

  async onModuleInit() {
    // In production, create the bucket with your infrastructure instead
    if (process.env.NODE_ENV !== 'production') {
      await this.ensureBucket();
    }
  }

  onModuleDestroy() {
    this.client.destroy();
  }

  async putObject(
    key: string,
    body: Buffer,
    contentType: string,
  ): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
  }

  async deleteObject(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
    );
  }

  /**
   * A URL that downloads the object, saved as `filename`, for the next few
   * minutes. Anyone holding it can download, so only give it to a caller who
   * is allowed to see the file.
   */
  getDownloadUrl(key: string, filename: string): Promise<string> {
    return getSignedUrl(
      this.client,
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ResponseContentDisposition: attachmentDisposition(filename),
      }),
      { expiresIn: DOWNLOAD_URL_TTL_SECONDS },
    );
  }

  private async ensureBucket(): Promise<void> {
    const abortSignal = AbortSignal.timeout(BUCKET_SETUP_TIMEOUT_MS);
    try {
      if (await this.bucketExists(abortSignal)) {
        return;
      }
      await this.client.send(new CreateBucketCommand({ Bucket: this.bucket }), {
        abortSignal,
      });
      this.logger.log(`Created bucket "${this.bucket}"`);
    } catch (error) {
      // Only uploads and downloads need storage, so let the API start anyway
      this.logger.warn(
        `Could not set up bucket "${this.bucket}" at ${process.env.S3_ENDPOINT}. Is storage running? Try \`npm run services:init\`. ${String(error)}`,
      );
    }
  }

  private async bucketExists(abortSignal: AbortSignal): Promise<boolean> {
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }), {
        abortSignal,
      });
      return true;
    } catch (error) {
      if (error instanceof NotFound) {
        return false;
      }
      throw error;
    }
  }
}

/**
 * A `Content-Disposition` header that downloads as `filename`: the exact UTF-8
 * name, plus an ASCII fallback for clients that ignore `filename*` (RFC 6266)
 */
export function attachmentDisposition(filename: string): string {
  const fallback = filename.replace(/[^\x20-\x7e]|["\\%]/g, '_');
  const encoded = encodeURIComponent(filename).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}
