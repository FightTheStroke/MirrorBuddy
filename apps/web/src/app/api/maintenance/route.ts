import { NextResponse } from 'next/server';
import { pipe, withSentry } from '@/lib/api/middlewares';
import {
  getMaintenanceState,
  getUpcomingMaintenanceWindow,
} from '@/lib/maintenance/maintenance-service';

// Reads the database, so it must not be prerendered at build time; clients still get a 30 s cache.
export const dynamic = 'force-dynamic';

const CACHE_HEADERS = { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=30' };

export const GET = pipe(withSentry('/api/maintenance'))(async () => {
  const state = await getMaintenanceState();

  if (state.isActive) {
    return NextResponse.json(
      {
        status: 'active',
        message: state.message,
        severity: state.severity,
        estimatedEndTime: state.estimatedEndTime?.toISOString(),
      },
      { headers: CACHE_HEADERS },
    );
  }

  const upcomingWindow = await getUpcomingMaintenanceWindow();
  if (upcomingWindow) {
    return NextResponse.json(
      {
        status: 'upcoming',
        message: upcomingWindow.message,
        severity: upcomingWindow.severity,
        startTime: upcomingWindow.startTime.toISOString(),
        endTime: upcomingWindow.endTime.toISOString(),
      },
      { headers: CACHE_HEADERS },
    );
  }

  return NextResponse.json({ status: 'none' }, { headers: CACHE_HEADERS });
});
