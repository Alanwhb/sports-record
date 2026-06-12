import { describe, it, expect } from '@jest/globals';
import {
  createMovementSchema,
  createFitnessSchema,
  createRecordSchema,
  fitnessSetSchema,
  movementCategoryEnum,
  movementAreaEnum,
} from '@/lib/validations';

describe('Movement Validation', () => {
  it('接受有效的动作创建参数', () => {
    const result = createMovementSchema.safeParse({
      name: '俯卧撑',
      category: 'count',
      area: 'chest',
    });
    expect(result.success).toBe(true);
  });

  it('拒绝缺少必填字段', () => {
    const result = createMovementSchema.safeParse({ name: '俯卧撑' });
    expect(result.success).toBe(false);
  });

  it('拒绝无效的 category 枚举值', () => {
    const result = createMovementSchema.safeParse({
      name: '测试',
      category: 'invalid',
      area: 'chest',
    });
    expect(result.success).toBe(false);
  });

  it('拒绝无效的 area 枚举值', () => {
    const result = createMovementSchema.safeParse({
      name: '测试',
      category: 'count',
      area: 'invalid',
    });
    expect(result.success).toBe(false);
  });

  it('拒绝空名称', () => {
    const result = createMovementSchema.safeParse({
      name: '',
      category: 'count',
      area: 'chest',
    });
    expect(result.success).toBe(false);
  });
});

describe('Fitness Set Validation', () => {
  it('接受有效的组参数', () => {
    const result = fitnessSetSchema.safeParse({
      setNumber: 1,
      reps: 10,
      durationSeconds: 0,
      weightKg: 20,
      restSeconds: 60,
    });
    expect(result.success).toBe(true);
  });

  it('拒绝非正整数的组号', () => {
    const result = fitnessSetSchema.safeParse({
      setNumber: 0,
      reps: 10,
      durationSeconds: 0,
      weightKg: 20,
      restSeconds: 60,
    });
    expect(result.success).toBe(false);
  });
});

describe('Fitness Validation', () => {
  const validMovement = {
    movementId: '550e8400-e29b-41d4-a716-446655440000',
    sortOrder: 0,
    sets: [
      {
        setNumber: 1,
        reps: 10,
        durationSeconds: 0,
        weightKg: 20,
        restSeconds: 60,
      },
    ],
  };

  it('接受有效的训练计划创建参数', () => {
    const result = createFitnessSchema.safeParse({
      name: '胸肌训练',
      movements: [validMovement],
    });
    expect(result.success).toBe(true);
  });

  it('拒绝不含动作的计划', () => {
    const result = createFitnessSchema.safeParse({
      name: '胸肌训练',
      movements: [],
    });
    expect(result.success).toBe(false);
  });

  it('拒绝缺少计划名称', () => {
    const result = createFitnessSchema.safeParse({
      movements: [validMovement],
    });
    expect(result.success).toBe(false);
  });
});

describe('Record Validation', () => {
  const validMovement = {
    movementId: '550e8400-e29b-41d4-a716-446655440000',
    sortOrder: 0,
    sets: [
      {
        setNumber: 1,
        reps: 10,
        durationSeconds: 0,
        weightKg: 20,
        restSeconds: 60,
        isCompleted: true,
      },
    ],
  };

  it('接受有效的训练记录创建参数', () => {
    const result = createRecordSchema.safeParse({
      name: '今日训练',
      startedAt: '2026-06-02T10:00:00.000Z',
      movements: [validMovement],
    });
    expect(result.success).toBe(true);
  });

  it('接受含备注和完成时间的记录', () => {
    const result = createRecordSchema.safeParse({
      name: '今日训练',
      startedAt: '2026-06-02T10:00:00.000Z',
      finishedAt: '2026-06-02T11:00:00.000Z',
      note: '状态不错',
      movements: [validMovement],
    });
    expect(result.success).toBe(true);
  });

  it('拒绝空的训练名称', () => {
    const result = createRecordSchema.safeParse({
      name: '',
      startedAt: '2026-06-02T10:00:00.000Z',
      movements: [validMovement],
    });
    expect(result.success).toBe(false);
  });

  it('拒绝无效的日期格式', () => {
    const result = createRecordSchema.safeParse({
      name: '训练',
      startedAt: 'invalid-date',
      movements: [validMovement],
    });
    expect(result.success).toBe(false);
  });

  it('拒绝不含动作的记录', () => {
    const result = createRecordSchema.safeParse({
      name: '训练',
      startedAt: '2026-06-02T10:00:00.000Z',
      movements: [],
    });
    expect(result.success).toBe(false);
  });
});

describe('Enums', () => {
  it('movementCategoryEnum 接受有效值', () => {
    expect(movementCategoryEnum.safeParse('time').success).toBe(true);
    expect(movementCategoryEnum.safeParse('count').success).toBe(true);
    expect(movementCategoryEnum.safeParse('invalid').success).toBe(false);
  });

  it('movementAreaEnum 接受所有 7 个部位', () => {
    const areas = [
      'chest',
      'shoulder',
      'back',
      'abdomen',
      'arm',
      'leg',
      'body',
    ];
    for (const area of areas) {
      expect(movementAreaEnum.safeParse(area).success).toBe(true);
    }
  });
});
