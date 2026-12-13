import { Module } from '@nestjs/common';
import { StorageService } from './storage.service';

// Import this module wherever a feature needs to store files
@Module({
  providers: [StorageService],
  exports: [StorageService],
})
export class StorageModule {}
