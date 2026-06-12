import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUser } from '@/lib/api-helpers';
import { createRecordSchema } from '@/lib/validations';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const user = await getAuthenticatedUser(req, res);
  if (!user) return;

  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ message: `方法 ${req.method} 不允许` });
  }

  const parsed = createRecordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      message: '请求参数校验失败',
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const { name, startedAt, finishedAt, note, movements } = parsed.data;

  const record = await prisma.$transaction(async (tx) => {
    const newRecord = await tx.record.create({
      data: {
        name,
        userId: user.id,
        startedAt: new Date(startedAt),
        finishedAt: finishedAt ? new Date(finishedAt) : null,
        note: note ?? null,
      },
    });

    for (const rm of movements) {
      const recordMovement = await tx.recordMovement.create({
        data: {
          recordId: newRecord.id,
          movementId: rm.movementId,
          sortOrder: rm.sortOrder,
        },
      });

      for (const s of rm.sets) {
        await tx.recordSet.create({
          data: {
            recordMovementId: recordMovement.id,
            setNumber: s.setNumber,
            reps: s.reps,
            durationSeconds: s.durationSeconds,
            weightKg: s.weightKg,
            restSeconds: s.restSeconds,
            isCompleted: s.isCompleted,
          },
        });
      }
    }

    return tx.record.findUnique({
      where: { id: newRecord.id },
      include: {
        recordMovements: {
          orderBy: { sortOrder: 'asc' },
          include: {
            movement: true,
            sets: { orderBy: { setNumber: 'asc' } },
          },
        },
      },
    });
  });

  return res.status(201).json({ record });
}
