import { z } from 'zod';
import { fileResponseSchema } from './file.response';

// Response from GET /files: the caller's organization's files, newest first
export const fileListResponseSchema = z.object({
  files: z.array(fileResponseSchema),
});
export type FileListResponse = z.infer<typeof fileListResponseSchema>;
