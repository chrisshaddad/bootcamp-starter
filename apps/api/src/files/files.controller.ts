import {
  Controller,
  Get,
  Param,
  ParseFilePipe,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { User } from '@repo/db';
import {
  FILE_UPLOAD_FIELD,
  MAX_FILE_UPLOAD_BYTES,
  type FileDownloadUrlResponse,
  type FileListResponse,
  type FileResponse,
} from '@repo/contracts';
import { CurrentUser } from '../auth/decorators';
import { DevelopmentOnlyGuard } from '../common';
import { FilesService } from './files.service';

/**
 * Backs the local-only storage page in the web app (/dev/storage). Remove
 * DevelopmentOnlyGuard when you build a real file feature on top of it.
 */
@Controller('files')
@UseGuards(DevelopmentOnlyGuard)
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Get()
  async findAll(@CurrentUser() user: User): Promise<FileListResponse> {
    return this.filesService.findAll(user);
  }

  // multipart/form-data with the file in the `file` field
  @Post()
  @UseInterceptors(
    FileInterceptor(FILE_UPLOAD_FIELD, {
      // Past the limit multer stops reading, and Nest answers 413
      limits: { fileSize: MAX_FILE_UPLOAD_BYTES, files: 1 },
      // Browsers send UTF-8 filenames, which multer reads as Latin-1 by default
      defParamCharset: 'utf8',
    }),
  )
  async upload(
    @CurrentUser() user: User,
    @UploadedFile(new ParseFilePipe()) file: Express.Multer.File,
  ): Promise<FileResponse> {
    return this.filesService.upload(user, file);
  }

  @Get(':id/download-url')
  async getDownloadUrl(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<FileDownloadUrlResponse> {
    return this.filesService.getDownloadUrl(user, id);
  }
}
