import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import type { Prisma, User } from '@repo/db';
import type {
  FileDownloadUrlResponse,
  FileListResponse,
  FileResponse,
} from '@repo/contracts';
import { PrismaService } from '../database/prisma.service';
import { StorageService } from '../storage/storage.service';

const fileSelect = {
  id: true,
  filename: true,
  contentType: true,
  size: true,
  createdAt: true,
  uploadedBy: { select: { id: true, name: true, email: true } },
} satisfies Prisma.StoredFileSelect;

type UploadedFile = Pick<
  Express.Multer.File,
  'originalname' | 'mimetype' | 'size' | 'buffer'
>;

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  /**
   * The newest 100 files of the user's organization
   */
  async findAll(user: User): Promise<FileListResponse> {
    const files = await this.prisma.storedFile.findMany({
      where: { organizationId: organizationIdOf(user) },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: fileSelect,
    });

    return { files };
  }

  /**
   * Store the bytes in the bucket, then record them in the database
   */
  async upload(user: User, file: UploadedFile): Promise<FileResponse> {
    const organizationId = organizationIdOf(user);
    // The user's filename is only metadata: keys stay predictable and safe
    const key = `organizations/${organizationId}/${randomUUID()}`;
    const contentType = file.mimetype || 'application/octet-stream';

    await this.storage.putObject(key, file.buffer, contentType);

    try {
      return await this.prisma.storedFile.create({
        data: {
          key,
          organizationId,
          uploadedById: user.id,
          filename: file.originalname || 'untitled',
          contentType,
          size: file.size,
        },
        select: fileSelect,
      });
    } catch (error) {
      // Don't leave behind an object that no row points to
      await this.storage.deleteObject(key).catch((cleanupError: unknown) => {
        this.logger.error(
          `Could not delete orphaned object ${key}`,
          cleanupError,
        );
      });
      throw error;
    }
  }

  /**
   * A short-lived link to download one of the organization's files
   */
  async getDownloadUrl(
    user: User,
    id: string,
  ): Promise<FileDownloadUrlResponse> {
    const file = await this.prisma.storedFile.findFirst({
      where: { id, organizationId: organizationIdOf(user) },
      select: { key: true, filename: true },
    });

    if (!file) {
      throw new NotFoundException(`File with ID ${id} not found`);
    }

    return { url: await this.storage.getDownloadUrl(file.key, file.filename) };
  }
}

/**
 * Files belong to an organization, so platform admins (who have none) can't
 * store any
 */
function organizationIdOf(user: User): string {
  if (!user.organizationId) {
    throw new ForbiddenException(
      'Files belong to an organization. Sign in as an organization admin or member.',
    );
  }
  return user.organizationId;
}
