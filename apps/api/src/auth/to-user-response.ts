import type { User } from '@repo/db';
import type { UserResponse } from '@repo/contracts';

/**
 * Maps a database user to the shape exposed on the wire
 */
export function toUserResponse(user: User): UserResponse {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    organizationId: user.organizationId,
    isConfirmed: user.isConfirmed,
  };
}
