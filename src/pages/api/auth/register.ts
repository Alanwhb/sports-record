import type { NextApiRequest, NextApiResponse } from 'next';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';

type Data = {
  message: string;
  user?: {
    id: string;
    email: string;
    name: string | null;
  };
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<Data>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: '方法不允许' });
  }

  const { name, email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: '邮箱和密码为必填项' });
  }

  if (password.length < 6) {
    return res.status(400).json({ message: '密码长度至少为 6 位' });
  }

  try {
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return res.status(409).json({ message: '该邮箱已被注册' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          name: name || null,
          email,
        },
      });

      await tx.userCredential.create({
        data: {
          userId: newUser.id,
          password: hashedPassword,
        },
      });

      return newUser;
    });

    return res.status(201).json({
      message: '注册成功',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    });
  } catch (error) {
    console.error('注册失败:', error);
    return res.status(500).json({ message: '服务器内部错误' });
  }
}
