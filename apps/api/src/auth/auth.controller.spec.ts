import { Test, TestingModule } from '@nestjs/testing';
import type { Response } from 'express';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { SESSION_COOKIE_NAME } from './session.constants';

describe('AuthController', () => {
  let controller: AuthController;
  const authService = { verifyMagicLink: jest.fn(), logout: jest.fn() };
  const response = { cookie: jest.fn(), clearCookie: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('sets an http-only session cookie after verifying a magic link', async () => {
    const user = { id: 'user-1' };
    authService.verifyMagicLink.mockResolvedValue({ sessionId: 's1', user });

    const result = await controller.verifyMagicLink(
      { token: 'token' },
      response as unknown as Response,
    );

    expect(result).toEqual({ user });
    expect(response.cookie).toHaveBeenCalledWith(
      SESSION_COOKIE_NAME,
      's1',
      expect.objectContaining({ httpOnly: true, sameSite: 'lax' }),
    );
  });
});
