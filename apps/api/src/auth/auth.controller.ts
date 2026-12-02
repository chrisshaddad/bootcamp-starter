import {
  Controller,
  Post,
  Get,
  Body,
  Res,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';
import { AuthService } from './auth.service';
import { CurrentUser, Public } from './decorators';
import type { AuthenticatedRequest } from './guards/auth.guard';
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  sessionCookieOptions,
} from './session.constants';
import { toUserResponse } from './to-user-response';
import {
  magicLinkRequestSchema,
  magicLinkVerifyRequestSchema,
  type LogoutResponse,
  type MagicLinkRequest,
  type MagicLinkResponse,
  type MagicLinkVerifyRequest,
  type MagicLinkVerifyResponse,
  type UserResponse,
} from '@repo/contracts';
import type { User } from '@repo/db';
import { ZodValidationPipe } from '../common/pipes';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('magic-link')
  @HttpCode(HttpStatus.OK)
  async requestMagicLink(
    @Body(new ZodValidationPipe(magicLinkRequestSchema)) body: MagicLinkRequest,
  ): Promise<MagicLinkResponse> {
    return this.authService.requestMagicLink(body.email);
  }

  @Public()
  @Post('magic-link/verify')
  @HttpCode(HttpStatus.OK)
  async verifyMagicLink(
    @Body(new ZodValidationPipe(magicLinkVerifyRequestSchema))
    body: MagicLinkVerifyRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<MagicLinkVerifyResponse> {
    const { sessionId, user } = await this.authService.verifyMagicLink(
      body.token,
    );

    // Set session cookie
    response.cookie(SESSION_COOKIE_NAME, sessionId, {
      ...sessionCookieOptions(),
      maxAge: SESSION_TTL_SECONDS * 1000,
    });

    return { user };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<LogoutResponse> {
    const sessionId = request.sessionId;

    if (sessionId) {
      await this.authService.logout(sessionId);
    }

    // Clear session cookie
    response.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions());

    return { success: true };
  }

  @Get('me')
  getCurrentUser(@CurrentUser() user: User): UserResponse {
    return toUserResponse(user);
  }
}
