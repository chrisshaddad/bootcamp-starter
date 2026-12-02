import { UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard, type AuthenticatedRequest } from './auth.guard';
import { SESSION_COOKIE_NAME } from '../session.constants';
import type { SessionService } from '../session.service';

describe('AuthGuard', () => {
  const validateSession = jest.fn();
  const clearCookie = jest.fn();
  const guard = new AuthGuard(new Reflector(), {
    validateSession,
  } as unknown as SessionService);

  const contextFor = (request: Partial<AuthenticatedRequest>) =>
    ({
      getHandler: () => () => undefined,
      getClass: () => class {},
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => ({ clearCookie }),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => jest.resetAllMocks());

  it('rejects requests without a session cookie', async () => {
    await expect(
      guard.canActivate(contextFor({ cookies: {} })),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(clearCookie).not.toHaveBeenCalled();
  });

  it('clears the cookie when the session is no longer valid', async () => {
    validateSession.mockResolvedValue(null);

    await expect(
      guard.canActivate(
        contextFor({ cookies: { [SESSION_COOKIE_NAME]: 'stale' } }),
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(clearCookie).toHaveBeenCalledWith(
      SESSION_COOKIE_NAME,
      expect.objectContaining({ path: '/' }),
    );
  });

  it('keeps the cookie when validation fails unexpectedly', async () => {
    validateSession.mockRejectedValue(new Error('Redis is down'));

    await expect(
      guard.canActivate(
        contextFor({ cookies: { [SESSION_COOKIE_NAME]: 'valid' } }),
      ),
    ).rejects.toThrow('Redis is down');
    expect(clearCookie).not.toHaveBeenCalled();
  });

  it('attaches the user and session to the request', async () => {
    const user = { id: 'user-1' };
    validateSession.mockResolvedValue(user);
    const request: Partial<AuthenticatedRequest> = {
      cookies: { [SESSION_COOKIE_NAME]: 'valid' },
    };

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(request.user).toBe(user);
    expect(request.sessionId).toBe('valid');
  });
});
