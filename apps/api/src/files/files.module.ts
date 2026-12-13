import { Module } from '@nestjs/common';
import { StorageModule } from '../storage/storage.module';
import { FilesController } from './files.controller';
import { FilesService } from './files.service';

@Module({
  imports: [StorageModule],
  providers: [FilesService],
  controllers: [FilesController],
})
export class FilesModule {}
