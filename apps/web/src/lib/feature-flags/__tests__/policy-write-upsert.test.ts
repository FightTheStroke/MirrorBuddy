// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const tx = vi.hoisted(() => ({
  featureFlag: { findUnique: vi.fn(), update: vi.fn(), create: vi.fn(), upsert: vi.fn() },
}));

vi.mock('@/lib/db', () => ({
  prisma: { $transaction: vi.fn(async (run: (client: typeof tx) => Promise<void>) => run(tx)) },
}));

import { persistFeaturePolicy } from '../policy-write-persistence';

describe('persistFeaturePolicy first write of a default flag', () => {
  beforeEach(() => vi.clearAllMocks());

  it('upserts instead of creating, so a concurrent first write cannot hit P2002', async () => {
    tx.featureFlag.findUnique.mockResolvedValue(null);

    await persistFeaturePolicy('voice_realtime', { status: 'degraded', updatedBy: 'admin' });

    expect(tx.featureFlag.create).not.toHaveBeenCalled();
    expect(tx.featureFlag.upsert).toHaveBeenCalledWith({
      where: { id: 'voice_realtime' },
      update: { status: 'degraded', updatedBy: 'admin' },
      create: expect.objectContaining({
        id: 'voice_realtime',
        name: 'Real-time Voice',
        status: 'degraded',
        updatedBy: 'admin',
      }),
    });
  });

  it('still rejects an unknown flag without writing', async () => {
    tx.featureFlag.findUnique.mockResolvedValue(null);

    await expect(persistFeaturePolicy('nope_flag', { status: 'enabled' })).rejects.toThrow(
      'Unknown feature flag',
    );
    expect(tx.featureFlag.upsert).not.toHaveBeenCalled();
  });
});
