import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({ validateAuth: vi.fn(), validateSessionOwnership: vi.fn() }));
vi.mock('@/lib/auth/server', () => mocks);
vi.mock('@/lib/realtime/tool-events', () => ({
  registerClient: vi.fn(),
  unregisterClient: vi.fn(),
  sendHeartbeat: vi.fn(),
  HEARTBEAT_INTERVAL_MS: 1000,
}));
vi.mock('@/lib/mindmap/snapshot-stream', () => ({ mindmapSnapshotStream: vi.fn() }));
vi.mock('@/lib/logger', () => {
  const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn(), child: vi.fn() };
  log.child.mockReturnValue(log);
  return { logger: log };
});

import { GET } from '../route';

const req = (qs: string) => new NextRequest(`http://localhost/api/tools/sse?${qs}`);

describe('GET /api/tools/sse', () => {
  beforeEach(() => vi.clearAllMocks());

  it('rejects unauthenticated callers', async () => {
    mocks.validateAuth.mockResolvedValue({ authenticated: false });
    const res = await GET(req('sessionId=abc'));
    expect(res.status).toBe(401);
  });

  it('rejects a session the user does not own', async () => {
    mocks.validateAuth.mockResolvedValue({ authenticated: true, userId: 'u1' });
    mocks.validateSessionOwnership.mockResolvedValue(false);
    const res = await GET(req('sessionId=abc'));
    expect(res.status).toBe(403);
  });

  it('opens the event stream for the owner', async () => {
    mocks.validateAuth.mockResolvedValue({ authenticated: true, userId: 'u1' });
    mocks.validateSessionOwnership.mockResolvedValue(true);
    const res = await GET(req('sessionId=abc'));
    expect(res.headers.get('Content-Type')).toBe('text/event-stream');
    await res.body?.cancel();
  });
});
