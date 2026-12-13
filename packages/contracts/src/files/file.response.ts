import { z } from 'zod';
import { dateSchema } from '../common';

// A stored file's metadata. Response from POST /files, and a GET /files item.
export const fileResponseSchema = z.object({
  id: z.uuid(),
  filename: z.string(),
  contentType: z.string(),
  size: z.number().int().nonnegative(), // Bytes
  createdAt: dateSchema,
  uploadedBy: z
    .object({
      id: z.uuid(),
      name: z.string(),
      email: z.email(),
    })
    .nullable(), // null once the uploader's account is deleted
});
export type FileResponse = z.infer<typeof fileResponseSchema>;
