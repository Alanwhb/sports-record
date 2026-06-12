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

  // 解析 year/month 参数，默认当前月
  const now = new Date();
  const year = parseInt(req.query.year as string) || now.getFullYear();
  const month = parseInt(req.query.month as string) || now.getMonth() + 1;

  // 计算月首和月末
  const firstDay = new Date(year, month - 1, 1, 0, 0, 0, 0);
  const lastDay = new Date(year, month, 0, 23, 59, 59, 999);

  const records = await prisma.record.findMany({
    where: {
      userId: user.id,
      deletedAt: null,
      startedAt: { gte: firstDay, lte: lastDay },
    },
    orderBy: { startedAt: 'desc' },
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

  return res.status(200).json({ records });
}
