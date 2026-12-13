import { CanActivate, Injectable, NotFoundException } from '@nestjs/common';

/**
 * Hides a route outside local development: in production it answers 404, as
 * if the route did not exist. Use it for demo and debugging endpoints.
 */
@Injectable()
export class DevelopmentOnlyGuard implements CanActivate {
  canActivate(): boolean {
    if (process.env.NODE_ENV === 'production') {
      throw new NotFoundException();
    }
    return true;
  }
}
