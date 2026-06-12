import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedUser } from '@/lib/api-helpers';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const user = await getAuthenticatedUser(req, res);
  if (!user) return;

  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ message: `方法 ${req.method} 不允许` });
  }

  // 计算当前周的周一和周日
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0=周日, 1=周一...
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const monday = new Date(now);
  monday.setDate(now.getDate() + mondayOffset);
  monday.setHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  // 查询当前周的所有训练记录（含组完成状态）
  const records = await prisma.record.findMany({
    where: {
      userId: user.id,
      deletedAt: null,
      startedAt: { gte: monday, lte: sunday },
    },
    select: {
      startedAt: true,
      recordMovements: {
        select: {
          sets: {
            select: { isCompleted: true },
          },
        },
      },
    },
  });

  // 初始化 7 天，默认 0（无运动）
  const days = [0, 0, 0, 0, 0, 0, 0];

  for (const r of records) {
    const dateStr = r.startedAt.toISOString().slice(0, 10);
    const date = new Date(dateStr + 'T00:00:00');
    const diffDays = Math.round(
      (date.getTime() - monday.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays < 0 || diffDays > 6) continue;

    // 检查该条记录中是否至少有一组已完成
    const hasCompleted = r.recordMovements.some((rm) =>
      rm.sets.some((s) => s.isCompleted)
    );

    // 只要有一条记录有已完成组，当天就是"有完成运动"(1)，
    // 否则(所有组的 isCompleted 都是 false)记为"只有未完成"(2)，
    // 但已有 1 时不降级
    if (hasCompleted) {
      days[diffDays] = 1;
    } else if (days[diffDays] !== 1) {
      days[diffDays] = 2;
    }
  }

  return res.status(200).json({ days });
}
