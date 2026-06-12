# src — 前端与后端源码

## 目录结构

```
src/
├── lib/              # 工具模块
│   ├── api-helpers.ts # API 鉴权助手
│   ├── auth.ts       # NextAuth 配置
│   ├── prisma.ts     # Prisma Client 单例
│   └── validations.ts # Zod 请求校验 schema
├── pages/            # 页面路由（Pages Router）
│   ├── _app.tsx       # 应用入口（SessionProvider）
│   ├── index.tsx      # 首页
│   ├── login.tsx      # 登录页
│   ├── register.tsx   # 注册页
│   ├── dashboard.tsx  # 仪表盘（需登录）
│   └── api/          # API 路由
│       ├── auth/     # 认证 API
│       │   ├── [...nextauth].ts
│       │   └── register.ts
│       ├── movements/ # 动作 CRUD
│       ├── fitnesses/ # 训练计划 CRUD
│       └── records/  # 训练记录
│           ├── index.ts
│           ├── weekly.ts
│           └── monthly.ts
├── styles/
│   └── globals.css   # 全局样式
├── types/
│   └── next-auth.d.ts # NextAuth 类型扩展
└── __tests__/         # 测试用例
    ├── auth.test.ts
    ├── home.test.tsx
    ├── register.test.tsx
    └── api/           # API 测试
        ├── movements.test.ts
        └── validations.test.ts
```

## 页面路由

| 路径 | 说明 | 访问控制 |
|------|------|----------|
| `/` | 首页 | 公开 |
| `/login` | 登录 | 公开 |
| `/register` | 注册 | 公开 |
| `/dashboard` | 仪表盘 | 需登录 |

## API 路由

| 路径 | 方法 | 说明 |
|------|------|------|
| `/api/auth/[...nextauth]` | GET/POST | NextAuth 认证 |
| `/api/auth/register` | POST | 用户注册 |
| `/api/movements` | GET | 获取动作列表 |
| `/api/movements` | POST | 创建动作 |
| `/api/movements` | PUT | 编辑动作 |
| `/api/movements` | DELETE | 删除动作 |
| `/api/fitnesses` | GET | 获取训练计划列表 |
| `/api/fitnesses` | POST | 创建训练计划（事务） |
| `/api/fitnesses` | PUT | 编辑训练计划（事务） |
| `/api/fitnesses` | PATCH | 批量更新排序 |
| `/api/fitnesses` | DELETE | 删除训练计划 |
| `/api/records` | POST | 创建训练记录（事务） |
| `/api/records/weekly` | GET | 当周训练日期 |
| `/api/records/monthly` | GET | 月训练记录（含详情） |
