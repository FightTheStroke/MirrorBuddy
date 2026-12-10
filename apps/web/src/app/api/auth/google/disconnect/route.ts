/**
 * Disconnect Google Account
 * POST /api/auth/google/disconnect
 *
 * Revokes tokens and disconnects Google account.
 */

import { NextResponse } from 'next/server';
import { disconnectGoogleAccount } from '@/lib/google';
import { pipe, withSentry, withCSRF, withAuth } from '@/lib/api/middlewares';
import { withJsonBody } from '@/lib/api/middlewares/with-json-body';

export const revalidate = 0;
export const POST = pipe(
  withSentry('/api/auth/google/disconnect'),
  withJsonBody,
  withCSRF,
  withAuth,
)(async (ctx) => {
  const success = await disconnectGoogleAccount(ctx.userId!);

  if (!success) {
    return NextResponse.json(
      { error: 'Account not found or already disconnected' },
      { status: 404 },
    );
  }

  return NextResponse.json({ success: true });
});
