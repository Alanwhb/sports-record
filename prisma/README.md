# prisma — 数据库模型

## 技术

- **ORM**: Prisma 6
- **数据库**: PostgreSQL 16（Docker）

## 模型关系

```
User ──┬── UserCredential (密码认证)
       ├── Movement        (自定义动作)
       ├── Fitness         (训练计划)
       └── Record          (训练记录)

Fitness ──┬── FitnessMovement (计划-动作关联)
          └── FitnessSet      (动作组)

Record ──┬── RecordMovement (记录-动作关联)
         └── RecordSet      (动作组记录)

Movement ──┬── FitnessMovement
           └── RecordMovement
```

## 模型清单

### User（用户）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (UUID) | 主键 |
| name | String? | 昵称（可选） |
| email | String | 邮箱（唯一） |

### UserCredential（用户凭证）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (UUID) | 主键 |
| userId | String | 关联 User（唯一） |
| password | String | bcrypt 加密密码 |

### Movement（动作库）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (UUID) | 主键 |
| name | String | 动作名称 |
| category | enum | 分类：`time` / `count` |
| userId | String? | 创建者（null 为系统预设） |
| area | enum | 训练部位：`chest` / `shoulder` / `back` / `abdomen` / `arm` / `leg` / `body` |

### Fitness（训练计划）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (UUID) | 主键 |
| userId | String | 所属用户 |
| name | String | 计划名称 |

### FitnessMovement（计划-动作关联）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (UUID) | 主键 |
| fitnessId | String | 关联计划 |
| movementId | String | 关联动作 |
| sortOrder | Int | 排序序号 |

### FitnessSet（计划动作组）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (UUID) | 主键 |
| fitnessMovementId | String | 关联计划-动作 |
| setNumber | Int | 组号 |
| reps | Int | 次数 |
| durationSeconds | Int | 时长（秒） |
| weightKg | Float | 重量（kg） |
| restSeconds | Int | 组间休息（秒） |

### Record（训练记录）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | String (UUID) | 主键 |
| userId | String | 所属用户 |
| name | String | 本次训练名称 |
| startedAt | DateTime | 开始时间 |
| finishedAt | DateTime? | 结束时间 |
| note | String? | 训练笔记 |
| isCompleted | Boolean | 是否完成 |

### RecordMovement & RecordSet
结构与 FitnessMovement / FitnessSet 类似，额外包含 `isCompleted` 字段记录每组实际完成情况。

## 实体关系图

```mermaid
erDiagram
  User ||--o| UserCredential : "认证"
  User ||--o{ Movement : "创建"
  User ||--o{ Fitness : "制定"
  User ||--o{ Record : "产生"
  Movement ||--o{ FitnessMovement : "引用"
  Movement ||--o{ RecordMovement : "引用"
  Fitness ||--o{ FitnessMovement : "包含"
  FitnessMovement ||--o{ FitnessSet : "包含"
  Record ||--o{ RecordMovement : "包含"
  RecordMovement ||--o{ RecordSet : "包含"
```

## 常用命令

```bash
# 创建迁移
npx prisma migrate dev --name <迁移名称>

# 重置数据库（清空全部数据）
npx prisma migrate reset

# 打开 Prisma Studio（GUI 数据浏览）
npx prisma studio

# 生成 Prisma Client
npx prisma generate
```

## 环境变量

`DATABASE_URL` 在 `.env` 中配置，格式：

```
postgresql://用户名:密码@主机:端口/数据库名
```

## 软删除

User、Movement、Fitness、Record 四个核心实体支持软删除。每个表均包含 `deletedAt` 字段：

- `deletedAt: DateTime?` — 未删除时为 `null`，删除时记录时间戳
- 查询时需手动过滤 `WHERE deletedAt IS NULL`
- 子表数据（如 `FitnessSet`、`RecordMovement` 等）无需单独软删除
- `onDelete: Cascade` 在物理删除时仍生效，但业务层应优先使用软删除
