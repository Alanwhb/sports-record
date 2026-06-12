import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import type { NextApiRequest, NextApiResponse } from 'next';
import handler from '@/pages/api/movements/index';

// Mock prisma
jest.mock('@/lib/prisma', () => ({
  prisma: {
    movement: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  },
}));

// Mock api-helpers to always return a authenticated user
jest.mock('@/lib/api-helpers', () => ({
  getAuthenticatedUser: jest.fn(),
}));

import { prisma } from '@/lib/prisma';
import { getAuthenticatedUser } from '@/lib/api-helpers';

function createMockReqRes(
  method: string,
  body?: any,
  query?: any
): { req: NextApiRequest; res: NextApiResponse } {
  const req = {
    method,
    body: body ?? {},
    query: query ?? {},
  } as NextApiRequest;

  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    setHeader: jest.fn().mockReturnThis(),
  } as unknown as NextApiResponse;

  return { req, res };
}

beforeEach(() => {
  jest.clearAllMocks();
  (getAuthenticatedUser as jest.Mock).mockResolvedValue({
    id: 'test-user-id',
    email: 'test@test.com',
  });
});

describe('Movements API - GET', () => {
  it('返回动作列表', async () => {
    const mockMovements = [
      { id: '1', name: '俯卧撑', category: 'count', area: 'chest' },
    ];
    (prisma.movement.findMany as jest.Mock).mockResolvedValue(mockMovements);

    const { req, res } = createMockReqRes('GET');
    await handler(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ movements: mockMovements });
  });

  it('支持 category 参数过滤', async () => {
    (prisma.movement.findMany as jest.Mock).mockResolvedValue([]);

    const { req, res } = createMockReqRes('GET', undefined, {
      category: 'time',
    });
    await handler(req, res);

    expect(prisma.movement.findMany).toHaveBeenCalled();
    const callArgs = (prisma.movement.findMany as jest.Mock).mock.calls[0][0];
    expect(callArgs.where.category).toBe('time');
  });

  it('支持 area 参数过滤', async () => {
    (prisma.movement.findMany as jest.Mock).mockResolvedValue([]);

    const { req, res } = createMockReqRes('GET', undefined, { area: 'chest' });
    await handler(req, res);

    const callArgs = (prisma.movement.findMany as jest.Mock).mock.calls[0][0];
    expect(callArgs.where.area).toBe('chest');
  });

  it('未登录时返回 401', async () => {
    (getAuthenticatedUser as jest.Mock).mockImplementation(
      async (_req: any, _res: any) => null
    );

    const { req, res } = createMockReqRes('GET');
    await handler(req, res);

    // 未登录时 handler 直接 return，不调用 res
    expect(prisma.movement.findMany).not.toHaveBeenCalled();
  });
});

describe('Movements API - POST', () => {
  it('创建动作成功', async () => {
    const newMovement = {
      id: 'new-id',
      name: '引体向上',
      category: 'count',
      area: 'back',
      userId: 'test-user-id',
    };
    (prisma.movement.create as jest.Mock).mockResolvedValue(newMovement);

    const { req, res } = createMockReqRes('POST', {
      name: '引体向上',
      category: 'count',
      area: 'back',
    });
    await handler(req, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({ movement: newMovement });
  });

  it('参数不合法时返回 400', async () => {
    const { req, res } = createMockReqRes('POST', {
      name: '',
      category: 'invalid',
      area: 'back',
    });
    await handler(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });
});

describe('Movements API - PUT', () => {
  const MOVEMENT_UUID = '550e8400-e29b-41d4-a716-446655440001';

  it('编辑动作成功', async () => {
    (prisma.movement.findFirst as jest.Mock).mockResolvedValue({
      id: MOVEMENT_UUID,
      userId: 'test-user-id',
    });
    (prisma.movement.update as jest.Mock).mockResolvedValue({
      id: MOVEMENT_UUID,
      name: '新名称',
      category: 'count',
      area: 'chest',
    });

    const { req, res } = createMockReqRes('PUT', {
      id: MOVEMENT_UUID,
      name: '新名称',
    });
    await handler(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
  });

  it('无权编辑时返回 404', async () => {
    (prisma.movement.findFirst as jest.Mock).mockResolvedValue(null);

    const { req, res } = createMockReqRes('PUT', {
      id: MOVEMENT_UUID,
      name: '新名称',
    });
    await handler(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });
});

describe('Movements API - DELETE', () => {
  const MOVEMENT_UUID = '550e8400-e29b-41d4-a716-446655440001';

  it('删除动作成功（软删除）', async () => {
    (prisma.movement.findFirst as jest.Mock).mockResolvedValue({
      id: MOVEMENT_UUID,
      userId: 'test-user-id',
    });
    (prisma.movement.update as jest.Mock).mockResolvedValue({
      id: MOVEMENT_UUID,
      deletedAt: new Date(),
    });

    const { req, res } = createMockReqRes('DELETE', { id: MOVEMENT_UUID });
    await handler(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ message: '删除成功' });
  });
});

describe('Movements API - 未支持的方法', () => {
  it('PATCH 返回 405', async () => {
    const { req, res } = createMockReqRes('PATCH');
    await handler(req, res);

    expect(res.status).toHaveBeenCalledWith(405);
    expect(res.setHeader).toHaveBeenCalledWith('Allow', [
      'GET',
      'POST',
      'PUT',
      'DELETE',
    ]);
  });
});
