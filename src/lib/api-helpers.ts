import { getServerSession } from 'next-auth';
import type { NextApiRequest, NextApiResponse } from 'next';
import { authOptions } from './auth';

export type SessionUser = {
  id: string;
  email: string;
  name?: string | null;
};

/**
 * 从 API 请求中获取当前登录用户，未登录则返回 401
 */
export async function getAuthenticatedUser(
  req: NextApiRequest,
  res: NextApiResponse
): Promise<SessionUser | null> {
  const session = await getServerSession(req, res, authOptions);

  if (!session?.user?.id) {
    res.status(401).json({ message: '请先登录' });
    return null;
  }

  return {
    id: session.user.id,
    email: session.user.email ?? '',
    name: session.user.name,
  };
}
