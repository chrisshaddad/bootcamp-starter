import type { CookieOptions } from 'express';

export const SESSION_COOKIE_NAME = 'bootcamp_starter_session';
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

/**
 * Attributes shared by setting and clearing the cookie. Browsers only clear a
 * cookie when these match. A function, so NODE_ENV is read after .env loads.
 */
export function sessionCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  };
}
