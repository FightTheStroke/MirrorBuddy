import { NextResponse } from 'next/server';
import { pipe, withSentry, withCSRF, withAuth } from '@/lib/api/middlewares';
import { upgradeLegacySession, setSessionCookies } from '@/lib/auth/server';

export const POST = pipe(
  withSentry('/api/auth/session/upgrade'),
  withCSRF,
  withAuth,
)(async (ctx) => {
  const result = await upgradeLegacySession(ctx.authSession);
  const response = NextResponse.json({ success: true, upgraded: result.upgraded });
  if (result.upgraded) setSessionCookies(response.cookies, result.issued);
  return response;
});
