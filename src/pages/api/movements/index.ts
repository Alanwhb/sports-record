import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUser } from '@/lib/api-helpers';
import {
  createMovementSchema,
  updateMovementSchema,
  deleteMovementSchema,
} from '@/lib/validations';
import { Prisma } from '@prisma/client';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const user = await getAuthenticatedUser(req, res);
  if (!user) return;

  switch (req.method) {
    case 'GET':
      return handleGet(req, res, user);
    case 'POST':
      return handlePost(req, res, user);
    case 'PUT':
      return handlePut(req, res, user);
    case 'DELETE':
      return handleDelete(req, res, user);
    default:
      res.setHeader('Allow', ['GET', 'POST', 'PUT', 'DELETE']);
      return res.status(405).json({ message: `方法 ${req.method} 不允许` });
  }
}

// ─── 获取动作列表 ─────────────────────────────────
async function handleGet(
  req: NextApiRequest,
  res: NextApiResponse,
  user: { id: string }
) {
  const { category, area } = req.query;

  const where: Prisma.MovementWhereInput = {
    deletedAt: null,
    OR: [{ userId: null }, { userId: user.id }],
  };

  if (category && (category === 'time' || category === 'count')) {
    where.category = category;
  }
  if (
    area &&
    ['chest', 'shoulder', 'back', 'abdomen', 'arm', 'leg', 'body'].includes(
      area as string
    )
  ) {
    where.area = area as any;
  }

  const movements = await prisma.movement.findMany({
    where,
    orderBy: [{ userId: 'asc' }, { name: 'asc' }],
  });

  return res.status(200).json({ movements });
}

// ─── 创建动作 ─────────────────────────────────────
async function handlePost(
  req: NextApiRequest,
  res: NextApiResponse,
  user: { id: string }
) {
  const parsed = createMovementSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      message: '请求参数校验失败',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const movement = await prisma.movement.create({
    data: {
      ...parsed.data,
      userId: user.id,
    },
  });

  return res.status(201).json({ movement });
}

// ─── 编辑动作 ─────────────────────────────────────
async function handlePut(
  req: NextApiRequest,
  res: NextApiResponse,
  user: { id: string }
) {
  const parsed = updateMovementSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      message: '请求参数校验失败',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const { id, ...data } = parsed.data;

  const existing = await prisma.movement.findFirst({
    where: { id, userId: user.id, deletedAt: null },
  });
  if (!existing) {
    return res.status(404).json({ message: '动作不存在或无权编辑' });
  }

  const movement = await prisma.movement.update({
    where: { id },
    data,
  });

  return res.status(200).json({ movement });
}

// ─── 删除动作（软删除）─────────────────────────────
async function handleDelete(
  req: NextApiRequest,
  res: NextApiResponse,
  user: { id: string }
) {
  const parsed = deleteMovementSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      message: '请求参数校验失败',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const { id } = parsed.data;

  const existing = await prisma.movement.findFirst({
    where: { id, userId: user.id, deletedAt: null },
  });
  if (!existing) {
    return res.status(404).json({ message: '动作不存在或无权删除' });
  }

  await prisma.movement.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  return res.status(200).json({ message: '删除成功' });
}
