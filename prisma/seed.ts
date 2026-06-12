import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 开始播种测试数据...');

  // 1. 创建测试用户
  const hashedPassword = await bcrypt.hash('test123456', 10);

  const user = await prisma.user.upsert({
    where: { email: 'test@demo.com' },
    update: {},
    create: {
      name: '测试用户',
      email: 'test@demo.com',
    },
  });

  await prisma.userCredential.upsert({
    where: { userId: user.id },
    update: { password: hashedPassword },
    create: {
      userId: user.id,
      password: hashedPassword,
    },
  });

  console.log(`✅ 测试用户: test@demo.com / test123456`);

  // 2. 创建系统预设动作（由 Prisma 自动生成 UUID）
  const presetMovements = [
    { name: '卧推', category: 'count' as const, area: 'chest' as const },
    { name: '俯卧撑', category: 'count' as const, area: 'chest' as const },
    { name: '哑铃飞鸟', category: 'count' as const, area: 'chest' as const },
    { name: '引体向上', category: 'count' as const, area: 'back' as const },
    { name: '杠铃划船', category: 'count' as const, area: 'back' as const },
    { name: '深蹲', category: 'count' as const, area: 'leg' as const },
    { name: '硬拉', category: 'count' as const, area: 'leg' as const },
    { name: '平板支撑', category: 'time' as const, area: 'abdomen' as const },
    { name: '卷腹', category: 'count' as const, area: 'abdomen' as const },
  ];

  const movementIds: Record<string, string> = {};
  for (const m of presetMovements) {
    const created = await prisma.movement.create({
      data: { name: m.name, category: m.category, area: m.area, userId: null },
    });
    movementIds[m.name] = created.id;
  }
  console.log(`✅ ${presetMovements.length} 个系统预设动作`);

  // 3. 用户自定义动作
  for (const m of [
    { name: '自定义弯举', category: 'count' as const, area: 'arm' as const },
    { name: '自定义推举', category: 'count' as const, area: 'shoulder' as const },
  ]) {
    const created = await prisma.movement.create({
      data: { ...m, userId: user.id },
    });
    movementIds[m.name] = created.id;
  }
  console.log('✅ 2 个用户自定义动作');

  // 4. 训练计划：胸背训练日
  const fitness = await prisma.fitness.create({
    data: { userId: user.id, name: '胸背训练日', sortOrder: 0 },
  });

  const fm1 = await prisma.fitnessMovement.create({
    data: { fitnessId: fitness.id, movementId: movementIds['卧推'], sortOrder: 0 },
  });
  for (let i = 1; i <= 4; i++) {
    await prisma.fitnessSet.create({
      data: {
        fitnessMovementId: fm1.id,
        setNumber: i,
        reps: 10,
        durationSeconds: 0,
        weightKg: 40 + (i - 1) * 5,
        restSeconds: 90,
      },
    });
  }

  const fm2 = await prisma.fitnessMovement.create({
    data: { fitnessId: fitness.id, movementId: movementIds['引体向上'], sortOrder: 1 },
  });
  for (let i = 1; i <= 3; i++) {
    await prisma.fitnessSet.create({
      data: {
        fitnessMovementId: fm2.id,
        setNumber: i,
        reps: 8,
        durationSeconds: 0,
        weightKg: 0,
        restSeconds: 60,
      },
    });
  }
  console.log(`✅ 训练计划 "${fitness.name}"`);

  // 5. 今天的训练记录
  const now = new Date();
  const today9am = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 0, 0);
  const today1015 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 15, 0);

  const r1 = await prisma.record.create({
    data: {
      userId: user.id,
      name: '今日训练',
      startedAt: today9am,
      finishedAt: today1015,
      note: '状态不错',
      isCompleted: true,
    },
  });
  const rm1 = await prisma.recordMovement.create({
    data: { recordId: r1.id, movementId: movementIds['卧推'], sortOrder: 0 },
  });
  for (let i = 1; i <= 4; i++) {
    await prisma.recordSet.create({
      data: {
        recordMovementId: rm1.id,
        setNumber: i,
        reps: 10,
        durationSeconds: 0,
        weightKg: 40 + (i - 1) * 5,
        restSeconds: 90,
        isCompleted: true,
      },
    });
  }
  console.log(`✅ 训练记录 "${r1.name}"`);

  // 6. 昨天的训练记录
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const y14 = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate(), 14, 0, 0);
  const y1530 = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate(), 15, 30, 0);

  const r2 = await prisma.record.create({
    data: {
      userId: user.id,
      name: '腿部训练',
      startedAt: y14,
      finishedAt: y1530,
      isCompleted: true,
    },
  });
  const rm2 = await prisma.recordMovement.create({
    data: { recordId: r2.id, movementId: movementIds['深蹲'], sortOrder: 0 },
  });
  for (let i = 1; i <= 5; i++) {
    await prisma.recordSet.create({
      data: {
        recordMovementId: rm2.id,
        setNumber: i,
        reps: 12,
        durationSeconds: 0,
        weightKg: 50,
        restSeconds: 120,
        isCompleted: i < 5,
      },
    });
  }
  console.log(`✅ 训练记录 "${r2.name}"`);

  // 统计
  console.log(`\n📊 总计: ${await prisma.user.count()} 用户, ${await prisma.movement.count()} 动作, ${await prisma.fitness.count()} 计划, ${await prisma.record.count()} 记录`);
  console.log('🎉 播种完成！');
}

main()
  .catch((e) => {
    console.error('❌ 播种失败:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
