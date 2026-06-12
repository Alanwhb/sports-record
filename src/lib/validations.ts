import { z } from 'zod';

// ─── Enums ───────────────────────────────────────────
export const movementCategoryEnum = z.enum(['time', 'count']);
export const movementAreaEnum = z.enum([
  'chest',
  'shoulder',
  'back',
  'abdomen',
  'arm',
  'leg',
  'body',
]);

// ─── Movement ────────────────────────────────────────
export const createMovementSchema = z.object({
  name: z.string().min(1, '动作名称为必填项').max(100),
  category: movementCategoryEnum,
  area: movementAreaEnum,
});

export const updateMovementSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100).optional(),
  category: movementCategoryEnum.optional(),
  area: movementAreaEnum.optional(),
});

export const deleteMovementSchema = z.object({
  id: z.string().uuid(),
});

// ─── Fitness Set ────────────────────────────────────
export const fitnessSetSchema = z.object({
  setNumber: z.number().int().min(1),
  reps: z.number().int().min(0),
  durationSeconds: z.number().int().min(0),
  weightKg: z.number().min(0),
  restSeconds: z.number().int().min(0),
});

// ─── Fitness Movement ──────────────────────────────
export const fitnessMovementSchema = z.object({
  movementId: z.string().uuid(),
  sortOrder: z.number().int().min(0),
  sets: z.array(fitnessSetSchema).min(1, '每个动作至少包含一组'),
});

// ─── Fitness ────────────────────────────────────────
export const createFitnessSchema = z.object({
  name: z.string().min(1, '计划名称为必填项').max(50),
  sortOrder: z.number().int().min(0).optional(),
  movements: z.array(fitnessMovementSchema).min(1, '至少包含一个动作'),
});

export const updateFitnessSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(50).optional(),
  sortOrder: z.number().int().min(0).optional(),
  movements: z.array(fitnessMovementSchema).min(1).optional(),
});

export const deleteFitnessSchema = z.object({
  id: z.string().uuid(),
});

export const reorderFitnessesSchema = z.object({
  orders: z.array(z.object({
    id: z.string().uuid(),
    sortOrder: z.number().int().min(0),
  })),
});

// ─── Record Set ─────────────────────────────────────
export const recordSetSchema = z.object({
  setNumber: z.number().int().min(1),
  reps: z.number().int().min(0),
  durationSeconds: z.number().int().min(0),
  weightKg: z.number().min(0),
  restSeconds: z.number().int().min(0),
  isCompleted: z.boolean().default(false),
});

// ─── Record Movement ───────────────────────────────
export const recordMovementSchema = z.object({
  movementId: z.string().uuid(),
  sortOrder: z.number().int().min(0),
  sets: z.array(recordSetSchema).min(1, '每个动作至少包含一组'),
});

// ─── Record ──────────────────────────────────────────
export const createRecordSchema = z.object({
  name: z.string().min(1, '记录名称为必填项').max(50),
  startedAt: z.string().datetime({ message: '开始时间格式不正确' }),
  finishedAt: z.string().datetime().optional().nullable(),
  note: z.string().max(500).optional().nullable(),
  movements: z.array(recordMovementSchema).min(1, '至少包含一个动作'),
});

// ─── Weekly Query ────────────────────────────────────
export const weeklyQuerySchema = z.object({
  date: z.string().optional(), // 可指定某周的日期，默认当前时间
});
