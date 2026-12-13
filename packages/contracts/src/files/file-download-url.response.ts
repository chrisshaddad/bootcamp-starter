import { z } from 'zod';

// Response from GET /files/:id/download-url: a short-lived presigned URL that
// downloads the file straight from storage, no session cookie needed
export const fileDownloadUrlResponseSchema = z.object({
  url: z.url(),
});
export type FileDownloadUrlResponse = z.infer<
  typeof fileDownloadUrlResponseSchema
>;
