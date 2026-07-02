import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const isProduction = process.env.NODE_ENV === 'production';
  console.log(`🌱 开始播种数据（环境: ${isProduction ? '生产' : '开发/演示'}）...`);

  // ================================================================
  // 第一部分：系统预设数据（所有环境都需要）
  // 幂等策略：按名称查找，已存在则跳过，不存在才创建
  // ================================================================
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
  let createdCount = 0;
  for (const m of presetMovements) {
    // 关键：先查再写，保证幂等
    const existing = await prisma.movement.findFirst({
      where: { name: m.name, userId: null },
    });
    if (existing) {
      movementIds[m.name] = existing.id;
    } else {
      const created = await prisma.movement.create({
        data: { name: m.name, category: m.category, area: m.area, userId: null },
      });
      movementIds[m.name] = created.id;
      createdCount++;
    }
  }
  console.log(`✅ 系统预设动作: ${Object.keys(movementIds).length} 个（新增 ${createdCount} 个）`);

  // ================================================================
  // 第二部分：演示/测试数据（仅开发/演示环境）
  // 幂等策略：先清空旧演示数据，再重建 → 每次 seed 得到最新快照
  // ================================================================
  if (isProduction) {
    console.log('⏭️ 生产环境，跳过演示数据');
    await printSummary();
    return;
  }

  console.log('--- 开始播种演示数据 ---');

  // 清空旧的演示数据（按依赖顺序，先删子表再删父表）
  await prisma.recordSet.deleteMany({});
  await prisma.recordMovement.deleteMany({});
  await prisma.record.deleteMany({});
  await prisma.fitnessSet.deleteMany({});
  await prisma.fitnessMovement.deleteMany({});
  await prisma.fitness.deleteMany({});
  await prisma.movement.deleteMany({ where: { userId: { not: null } } });
  await prisma.userCredential.deleteMany({});
  await prisma.user.deleteMany({});

  // 1. 创建测试用户
  const hashedPassword = await bcrypt.hash('test123456', 10);

  const user = await prisma.user.create({
    data: {
      name: '测试用户',
      email: 'test@demo.com',
    },
  });

  await prisma.userCredential.create({
    data: {
      userId: user.id,
      password: hashedPassword,
    },
  });
  console.log('✅ 测试用户: test@demo.com / test123456');

  // 2. 用户自定义动作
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

  // 3. 训练计划：胸背训练日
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

  // 4. 今天的训练记录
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

  // 5. 昨天的训练记录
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

  await printSummary();
}

async function printSummary() {
  console.log(`\n📊 总计: ${await prisma.user.count()} 用户, ${await prisma.movement.count()} 动作, ${await prisma.fitness.count()} 计划, ${await prisma.record.count()} 记录`);
  console.log('🎉 播种完成！');
}

main()
  .then(async () => {
    await prisma.$disconnect();
    process.exit(0);  // 强制退出：tsx 可能保持事件循环不退出
  })
  .catch(async (e) => {
    console.error('❌ 播种失败:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
