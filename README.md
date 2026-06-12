# vsc-ds-sport

一个基于 Next.js 的体育数据管理平台（个人学习项目）。

## 技术栈

| 技术 | 用途 |
|------|------|
| Next.js 16 (Pages Router) | 全栈框架 |
| TypeScript | 类型安全 |
| React 19 | 前端 UI |
| PostgreSQL 16 | 数据库 |
| Prisma 6 | ORM |
| NextAuth.js 4 | 认证（账号密码登录） |
| bcryptjs | 密码加密 |
| Jest + React Testing Library | 测试 |

## 快速开始

### 前置条件

- Node.js >= 18
- Docker

### 1. 启动数据库

```bash
docker compose up -d
```

### 2. 初始化数据库

```bash
npx prisma migrate dev
```

### 3. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000

### 4. 运行测试

```bash
npm test
```

## 项目结构

```
.
├── docker-compose.yml      # PostgreSQL 容器配置
├── prisma/                  # 数据库模型与迁移
├── src/
│   ├── lib/                 # 工具库（Prisma, Auth 配置）
│   ├── pages/               # 页面与 API 路由
│   │   └── api/auth/        # 认证 API
│   ├── styles/              # 全局样式
│   ├── types/               # TypeScript 类型声明
│   └── __tests__/           # 测试文件
└── docs/                    # 补充文档
```

## 功能

- [x] 用户注册（邮箱 + 密码）
- [x] 用户登录 / 登出
- [x] 受保护的仪表盘页面
- [x] 登录状态感知的首页
- [x] 动作库（支持系统预设 + 自定义）
- [x] 训练计划（计划 → 动作 → 组）
- [x] 训练记录（记录 → 动作 → 完成情况）

## 数据库模型

### 核心实体关系

```
User ── UserCredential (密码)
User ── Movement (动作库)
User ── Fitness ── FitnessMovement ── FitnessSet
User ── Record  ── RecordMovement  ── RecordSet
```

详见 [`prisma/README.md`](./prisma/README.md)。

## 数据库验收

```bash
# 查看全部模型和数据
npx prisma studio
```

在 Prisma Studio 中可浏览所有表，验证：
1. `User` 表 — 用户信息
2. `UserCredential` 表 — 加密凭证
3. `Movement` 表 — 动作库
4. `Fitness → FitnessMovement → FitnessSet` — 计划链
5. `Record → RecordMovement → RecordSet` — 记录链

## 环境变量

参见 `.env` 文件：

| 变量 | 说明 |
|------|------|
| `DATABASE_URL` | PostgreSQL 连接字符串 |
| `NEXTAUTH_SECRET` | NextAuth 加密密钥 |
| `NEXTAUTH_URL` | 应用地址 |
