import { z } from 'zod';
import { organizationStatusSchema } from './organization-status.schema';

// Query string for GET /organizations (query values arrive as strings)
export const organizationListRequestSchema = z.object({
  status: organizationStatusSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type OrganizationListRequest = z.infer<
  typeof organizationListRequestSchema
>;
