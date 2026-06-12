import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUser } from '@/lib/api-helpers';
import {
  createFitnessSchema,
  updateFitnessSchema,
  deleteFitnessSchema,
  reorderFitnessesSchema,
} from '@/lib/validations';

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
    case 'PATCH':
      return handlePatch(req, res, user);
    case 'DELETE':
      return handleDelete(req, res, user);
    default:
      res.setHeader('Allow', ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
      return res.status(405).json({ message: `方法 ${req.method} 不允许` });
  }
}

// ─── 获取计划列表（按 sortOrder 排序）───────────────
async function handleGet(
  req: NextApiRequest,
  res: NextApiResponse,
  user: { id: string }
) {
  const fitnesses = await prisma.fitness.findMany({
    where: { userId: user.id, deletedAt: null },
    orderBy: { sortOrder: 'asc' },
    include: {
      fitnessMovements: {
        orderBy: { sortOrder: 'asc' },
        include: {
          movement: true,
          sets: { orderBy: { setNumber: 'asc' } },
        },
      },
    },
  });

  return res.status(200).json({ fitnesses });
}

// ─── 创建计划（事务：三张表）────────────────────────
async function handlePost(
  req: NextApiRequest,
  res: NextApiResponse,
  user: { id: string }
) {
  const parsed = createFitnessSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      message: '请求参数校验失败',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const { name, sortOrder, movements } = parsed.data;

  const fitness = await prisma.$transaction(async (tx) => {
    const newFitness = await tx.fitness.create({
      data: { name, sortOrder: sortOrder ?? 0, userId: user.id },
    });

    for (const fm of movements) {
      const fitnessMovement = await tx.fitnessMovement.create({
        data: {
          fitnessId: newFitness.id,
          movementId: fm.movementId,
          sortOrder: fm.sortOrder,
        },
      });

      for (const s of fm.sets) {
        await tx.fitnessSet.create({
          data: {
            fitnessMovementId: fitnessMovement.id,
            setNumber: s.setNumber,
            reps: s.reps,
            durationSeconds: s.durationSeconds,
            weightKg: s.weightKg,
            restSeconds: s.restSeconds,
          },
        });
      }
    }

    return tx.fitness.findUnique({
      where: { id: newFitness.id },
      include: {
        fitnessMovements: {
          orderBy: { sortOrder: 'asc' },
          include: {
            movement: true,
            sets: { orderBy: { setNumber: 'asc' } },
          },
        },
      },
    });
  });

  return res.status(201).json({ fitness });
}

// ─── 编辑计划（事务：删旧 + 重新写入）────────────────
async function handlePut(
  req: NextApiRequest,
  res: NextApiResponse,
  user: { id: string }
) {
  const parsed = updateFitnessSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      message: '请求参数校验失败',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const { id, name, sortOrder, movements } = parsed.data;

  const existing = await prisma.fitness.findFirst({
    where: { id, userId: user.id, deletedAt: null },
  });
  if (!existing) {
    return res.status(404).json({ message: '计划不存在或无权编辑' });
  }

  const fitness = await prisma.$transaction(async (tx) => {
    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (sortOrder !== undefined) updateData.sortOrder = sortOrder;

    if (Object.keys(updateData).length > 0) {
      await tx.fitness.update({ where: { id }, data: updateData });
    }

    if (movements) {
      const oldFms = await tx.fitnessMovement.findMany({
        where: { fitnessId: id },
      });
      for (const fm of oldFms) {
        await tx.fitnessSet.deleteMany({
          where: { fitnessMovementId: fm.id },
        });
      }
      await tx.fitnessMovement.deleteMany({ where: { fitnessId: id } });

      for (const fm of movements) {
        const fitnessMovement = await tx.fitnessMovement.create({
          data: {
            fitnessId: id,
            movementId: fm.movementId,
            sortOrder: fm.sortOrder,
          },
        });

        for (const s of fm.sets) {
          await tx.fitnessSet.create({
            data: {
              fitnessMovementId: fitnessMovement.id,
              setNumber: s.setNumber,
              reps: s.reps,
              durationSeconds: s.durationSeconds,
              weightKg: s.weightKg,
              restSeconds: s.restSeconds,
            },
          });
        }
      }
    }

    return tx.fitness.findUnique({
      where: { id },
      include: {
        fitnessMovements: {
          orderBy: { sortOrder: 'asc' },
          include: {
            movement: true,
            sets: { orderBy: { setNumber: 'asc' } },
          },
        },
      },
    });
  });

  return res.status(200).json({ fitness });
}

// ─── 批量重排序 ────────────────────────────────────
async function handlePatch(
  req: NextApiRequest,
  res: NextApiResponse,
  user: { id: string }
) {
  const parsed = reorderFitnessesSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      message: '请求参数校验失败',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const { orders } = parsed.data;

  // 验证所有计划都属于当前用户
  const ids = orders.map((o) => o.id);
  const owned = await prisma.fitness.count({
    where: { id: { in: ids }, userId: user.id, deletedAt: null },
  });
  if (owned !== ids.length) {
    return res.status(403).json({ message: '无权操作部分计划' });
  }

  await prisma.$transaction(
    orders.map((o) =>
      prisma.fitness.update({
        where: { id: o.id },
        data: { sortOrder: o.sortOrder },
      })
    )
  );

  return res.status(200).json({ message: '排序更新成功' });
}

// ─── 删除计划（软删除）─────────────────────────────
async function handleDelete(
  req: NextApiRequest,
  res: NextApiResponse,
  user: { id: string }
) {
  const parsed = deleteFitnessSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      message: '请求参数校验失败',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const { id } = parsed.data;

  const existing = await prisma.fitness.findFirst({
    where: { id, userId: user.id, deletedAt: null },
  });
  if (!existing) {
    return res.status(404).json({ message: '计划不存在或无权删除' });
  }

  await prisma.fitness.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  return res.status(200).json({ message: '删除成功' });
}
