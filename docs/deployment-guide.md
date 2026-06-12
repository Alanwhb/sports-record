# vsc-ds-sport 部署指南

> 基于 Next.js 16 + Prisma + PostgreSQL 的健身训练追踪应用

---

## 一、基础设施需求分析

| 组件 | 是否必需 | 说明 |
|------|---------|------|
| **Node.js** | ✅ 必需 | 运行 Next.js 应用，推荐 ≥ 18 LTS |
| **PostgreSQL** | ✅ 必需 | 数据库，当前版本 16 |
| **Nginx** | ⚠️ 强烈推荐 | 反向代理、SSL 终止、多项目路由 |
| **Redis** | ❌ 不需要 | 使用 JWT 会话（无状态），无需会话存储 |
| **Docker** | ⚠️ 可选 | 可简化部署，非必需 |
| **对象存储** | ❌ 不需要 | 无文件/图片上传功能 |
| **CDN** | ❌ 不需要 | 用户量 < 5，无全球加速需求 |
| **监控告警** | ⚠️ 可选 | 小规模部署可用免费方案 |

### 各依赖的用途

```
┌──────────────────────────────────────────┐
│              Nginx (反向代理)              │
│  ┌────────┐  ┌────────┐  ┌────────┐     │
│  │ 项目 A │  │ 项目 B │  │ 项目 C │ ... │
│  │:3001   │  │:3002   │  │:3003   │     │
│  └───┬────┘  └───┬────┘  └───┬────┘     │
│      │           │           │           │
│      └───────────┼───────────┘           │
│                  │                       │
│          ┌───────┴───────┐               │
│          │  PostgreSQL   │               │
│          │   (共用)      │               │
│          └───────────────┘               │
└──────────────────────────────────────────┘
```

---

## 二、为什么不需要 Redis？

NextAuth 配置为 **JWT 策略**（`session: { strategy: 'jwt' }`）：

```ts
session: {
  strategy: 'jwt',  // ← JWT 无状态，所有信息编码在 token 中
}
```

- ✅ 用户会话信息编码在 JWT Token 中，服务器无需存储
- ✅ 无需 Redis 做 session store
- ✅ 无需额外基础设施，多实例部署天然支持

如果未来改用 `database` 策略，才需要 Redis。

---

## 三、服务器配置推荐

### 3.1 单项目部署

| 资源 | 最低配置 | 推荐配置 |
|------|---------|---------|
| CPU | 1 核 | 2 核 |
| 内存 | 1 GB | 2 GB |
| 磁盘 | 10 GB | 20 GB（SSD） |
| 带宽 | 1 Mbps | 3 Mbps |

### 3.2 本项目（5用户以内）

```mermaid
pie title 内存占用分解 (单位 MB)
    "Next.js 进程" : 100
    "Prisma 查询引擎" : 40
    "PostgreSQL" : 80
    "操作系统" : 200
    "缓冲区" : 80
```

**总计约 500MB** → 2GB 服务器足够，运行流畅。

### 3.3 未来扩展：同一台服务器跑 5 个类似项目

```
项目 A (Next.js + Prisma)         → ~140 MB
项目 B (Next.js + Prisma)         → ~140 MB
项目 C (Next.js + Prisma)         → ~140 MB
项目 D (Next.js + Prisma)         → ~140 MB
项目 E (Next.js + Prisma)         → ~140 MB
公用 PostgreSQL                    → ~150 MB
Nginx 反向代理                     → ~20 MB
操作系统 (Ubuntu/Debian)           → ~300 MB
─────────────────────────────────────────
总计                               → ~1.2~1.7 GB
```

| 资源 | 最低配置 | **推荐配置** |
|------|---------|-------------|
| CPU | 2 核 | **4 核** |
| 内存 | 2 GB | **4 GB** |
| 磁盘 | 20 GB | **40 GB（SSD）** |

> **推荐方案**：4GB 内存 / 4 核 / 40GB SSD 的云服务器（约 ¥80-120/月）

---

## 四、部署方案选型

### 方案 A：Docker Compose 部署（推荐）

适合有 Docker 基础的团队，一键部署。

### 方案 B：PM2 + Systemd 部署

适合对 Docker 不熟悉，习惯传统运维方式。

### 方案 C：云平台（可选）

| 平台 | 适合场景 | 参考费用 |
|------|---------|---------|
| 阿里云 ECS | 国内低延迟 | ¥60-100/月 |
| 腾讯云 CVM | 国内低延迟 | ¥60-100/月 |
| 华为云 HECS | 入门级 | ¥40-80/月 |

推荐**阿里云 ECS 或腾讯云 CVM**，选择 **2核4G** 实例。

---

## 五、详细部署步骤

### 5.0 前置准备：服务器初始化

```bash
# 1. 连接服务器
ssh root@你的服务器IP

# 2. 更新系统
apt update && apt upgrade -y

# 3. 安装 Node.js 18+（推荐使用 nvm）
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
source ~/.bashrc
nvm install 22
nvm alias default 22

# 验证
node -v  # 应输出 >= v18
npm -v

# 4. 安装 Nginx
apt install -y nginx

# 5. 安装 PM2（进程管理）
npm install -g pm2

# 6. 安装 PostgreSQL（如果不用 Docker）
apt install -y postgresql postgresql-contrib
```

---

### 5.1 方案 A：Docker Compose 部署（推荐）

#### 步骤 1：在服务器安装 Docker

```bash
curl -fsSL https://get.docker.com | bash
apt install -y docker-compose-plugin
```

#### 步骤 2：准备项目目录

```bash
mkdir -p /var/www/vsc-ds-sport
cd /var/www/vsc-ds-sport
```

#### 步骤 3：创建生产版 docker-compose.yml

```yaml
# /var/www/vsc-ds-sport/docker-compose.yml
services:
  postgres:
    image: postgres:16-alpine
    container_name: sport-db
    restart: always
    environment:
      POSTGRES_USER: sport
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: vsc_ds_sport
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - sport_net
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U sport -d vsc_ds_sport"]
      interval: 5s
      timeout: 5s
      retries: 5

  app:
    image: node:22-alpine
    container_name: sport-app
    restart: always
    ports:
      - "127.0.0.1:3001:3000"   # 仅本地监听，通过 Nginx 转发
    environment:
      - DATABASE_URL=postgresql://sport:${DB_PASSWORD}@postgres:5432/vsc_ds_sport
      - NEXTAUTH_SECRET=${NEXTAUTH_SECRET}
      - NEXTAUTH_URL=https://sport.你的域名.com
      - NODE_ENV=production
    working_dir: /app
    depends_on:
      postgres:
        condition: service_healthy
    networks:
      - sport_net
    volumes:
      - ./app:/app
    command: >
      sh -c "npx prisma migrate deploy && node server.js"

volumes:
  postgres_data:

networks:
  sport_net:
```

#### 步骤 4：构建并上传应用

```bash
# 在本地开发机执行构建
cd /Users/wanghaibin/Documents/sourceCode/exercise/vsc-ds-sport
npm run build

# 打包 standalone 产物（约 130MB）
tar -czf sport-deploy.tar.gz \
  -C .next/standalone . \
  --transform 's|^\.|app|' \
  public/ \
  prisma/ \
  node_modules/.prisma \
  node_modules/@prisma

# 上传到服务器
scp sport-deploy.tar.gz root@你的IP:/var/www/vsc-ds-sport/

# 在服务器解压
cd /var/www/vsc-ds-sport
tar -xzf sport-deploy.tar.gz
```

#### 步骤 5：配置环境变量

```bash
# /var/www/vsc-ds-sport/.env
DB_PASSWORD=your_strong_password_here
NEXTAUTH_SECRET=your_generated_secret_here
```

生成密钥：
```bash
openssl rand -base64 32
```

#### 步骤 6：启动

```bash
cd /var/www/vsc-ds-sport
docker compose up -d

# 查看日志
docker compose logs -f app
```

---

### 5.2 方案 B：PM2 直接部署（无 Docker）

#### 步骤 1：本地构建并上传

```bash
# 本地
cd /Users/wanghaibin/Documents/sourceCode/exercise/vsc-ds-sport

# 构建
npm run build

# 打包（仅 standalone 产物 + prisma schema）
tar -czf sport-deploy.tar.gz \
  .next/standalone/ \
  public/ \
  prisma/ \
  node_modules/.prisma \
  node_modules/@prisma \
  package.json

# 上传
scp sport-deploy.tar.gz root@你的IP:/var/www/vsc-ds-sport/
```

#### 步骤 2：服务器解压与安装

```bash
# 服务器
cd /var/www/vsc-ds-sport
mkdir -p app
tar -xzf sport-deploy.tar.gz -C app
cd app

# 创建 .env.local
cat > .env.local << 'EOF'
DATABASE_URL=postgresql://sport:密码@127.0.0.1:5432/vsc_ds_sport
NEXTAUTH_SECRET=你的密钥
NEXTAUTH_URL=https://sport.你的域名.com
EOF

# 安装生产依赖
cp .next/standalone/package.json ./
npm install --production

# 执行数据库迁移
npx prisma generate
npx prisma migrate deploy
```

#### 步骤 3：使用 PM2 启动

```bash
# 启动脚本 start.js（替换原 server.js 路径）
cat > ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: 'vsc-ds-sport',
    script: '.next/standalone/server.js',
    cwd: '/var/www/vsc-ds-sport/app',
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'production',
      PORT: 3001,
    },
    max_memory_restart: '500M',
    error_file: '/var/log/sport/error.log',
    out_file: '/var/log/sport/out.log',
    merge_logs: true,
    log_date_format: 'YYYY-MM-DD HH:mm:ss',
  }]
};
EOF

mkdir -p /var/log/sport
pm2 start ecosystem.config.js
pm2 save
pm2 startup  # 设置开机自启
```

---

### 5.3 Nginx 配置

无论用哪种方案，都需要配置 Nginx 反向代理。

#### 单项目配置

```nginx
# /etc/nginx/sites-available/vsc-ds-sport
upstream sport_app {
    server 127.0.0.1:3001;
    keepalive 64;
}

server {
    listen 80;
    server_name sport.你的域名.com;

    # SSL 配置（推荐使用 certbot 自动申请）
    # listen 443 ssl http2;
    # ssl_certificate /etc/letsencrypt/live/sport.你的域名.com/fullchain.pem;
    # ssl_certificate_key /etc/letsencrypt/live/sport.你的域名.com/privkey.pem;

    # 安全头
    add_header X-Frame-Options SAMEORIGIN;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";

    # 静态资源缓存（Next.js 的静态文件带 hash，可长期缓存）
    location /_next/static {
        proxy_pass http://sport_app;
        expires 365d;
        add_header Cache-Control "public, immutable";
    }

    location /static {
        proxy_pass http://sport_app;
        expires 30d;
        add_header Cache-Control "public";
    }

    # WebSocket 支持（HMR / Next.js）
    location /_next/webpack-hmr {
        proxy_pass http://sport_app;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }

    # 所有其他请求
    location / {
        proxy_pass http://sport_app;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # 超时设置
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # 限制上传大小（本应用无上传，但保留安全限制）
    client_max_body_size 10m;
}
```

#### 多项目配置（3-5 个类似项目共用一台服务器）

```nginx
# /etc/nginx/sites-available/multi-sport

# 项目 A - 健身追踪
upstream sport_a { server 127.0.0.1:3001; keepalive 64; }
# 项目 B - 其他健身
upstream sport_b { server 127.0.0.1:3002; keepalive 64; }
# 项目 C - （预留）
upstream sport_c { server 127.0.0.1:3003; keepalive 64; }

# 方式一：不同域名
server {
    listen 80;
    server_name sport-a.你的域名.com;
    location / { proxy_pass http://sport_a; ... }
}

server {
    listen 80;
    server_name sport-b.你的域名.com;
    location / { proxy_pass http://sport_b; ... }
}

# 方式二：同域名 + 路径区分
server {
    listen 80;
    server_name 你的域名.com;

    location /project-a/ {
        rewrite ^/project-a/(.*) /$1 break;
        proxy_pass http://sport_a;
    }

    location /project-b/ {
        rewrite ^/project-b/(.*) /$1 break;
        proxy_pass http://sport_b;
    }
}
```

#### 申请 SSL 证书

```bash
apt install -y certbot python3-certbot-nginx
certbot --nginx -d sport.你的域名.com

# 自动续期（certbot 自动添加定时任务）
certbot renew --dry-run
```

---

### 5.4 数据库迁移

```bash
# 方案 A（Docker 内执行）
docker compose exec app npx prisma migrate deploy

# 方案 B（PM2 直接执行）
cd /var/www/vsc-ds-sport/app
npx prisma migrate deploy

# 验证
npx prisma db push --accept-data-loss  # 仅开发环境
```

---

### 5.5 健康检查与验证

部署完成后，验证以下 URL：

```
# 浏览器访问
https://sport.你的域名.com/       → 应正常渲染首页
https://sport.你的域名.com/login  → 应显示登录页

# API 健康检查
curl https://sport.你的域名.com/api/records/weekly  → 返回 401（正常，未登录）
```

---

## 六、生产环境 Checklist

### 部署前

- [ ] 域名已购买并解析到服务器 IP
- [ ] 服务器已安装 Node.js 22+ 和 npm
- [ ] Nginx 已安装并配置反向代理
- [ ] SSL 证书已申请（certbot）
- [ ] PostgreSQL 已安装或 Docker 配置完成
- [ ] 数据库连接串正确
- [ ] `NEXTAUTH_SECRET` 已生成并配置（`openssl rand -base64 32`）
- [ ] `NEXTAUTH_URL` 设置为实际的域名地址
- [ ] 构建产物已上传（`npm run build` → standalone 目录）
- [ ] Prisma 迁移已执行（`prisma migrate deploy`）
- [ ] PM2/Docker 进程守护已配置
- [ ] 防火墙已开放端口（80/443）

### 部署后

- [ ] 首页正常渲染，无白屏
- [ ] 注册新用户正常
- [ ] 登录/登出正常
- [ ] 创建训练计划正常
- [ ] 开始训练、提交记录正常
- [ ] 查看历史记录正常
- [ ] PM2/Docker 进程正常运行
- [ ] `pm2 logs` 或 `docker logs` 无异常错误
- [ ] `pm2 save && pm2 startup` 已执行（开机自启）

### 安全加固

- [ ] 数据库端口仅允许本地访问（`127.0.0.1:5432`），不暴露公网
- [ ] 应用端口仅本地监听（`127.0.0.1:3001`）
- [ ] 数据库密码使用强密码（32位以上随机字符串）
- [ ] 禁用 root 远程登录，使用普通用户 + sudo
- [ ] 配置 SSH 密钥登录，禁用密码登录
- [ ] 启用 UFW 防火墙：仅开放 22, 80, 443 端口
- [ ] 定期更新系统安全补丁

---

## 七、运维常用命令

```bash
# 查看进程状态
pm2 status
pm2 show vsc-ds-sport

# 查看日志
pm2 logs vsc-ds-sport
pm2 logs vsc-ds-sport --lines 100

# 重启
pm2 restart vsc-ds-sport

# 重新加载（零停机）
pm2 reload vsc-ds-sport

# 内存监控
pm2 monit

# Docker 环境
docker compose ps
docker compose logs -f app
docker compose restart app

# 系统监控
htop                    # 实时进程/内存
df -h                   # 磁盘空间
free -h                 # 内存总量
netstat -tlnp           # 端口监听情况
nginx -t                # 测试 Nginx 配置
systemctl reload nginx  # 重载 Nginx

# 数据库备份
pg_dump -U sport -d vsc_ds_sport > backup_$(date +%Y%m%d).sql

# 数据库恢复
psql -U sport -d vsc_ds_sport < backup_20260601.sql
```

---

## 八、故障排查指南

### 502 Bad Gateway

```bash
# 1. 检查应用进程是否运行
pm2 status
# or
docker compose ps

# 2. 检查应用端口是否正常
curl -I http://127.0.0.1:3001

# 3. 检查 Nginx 配置
nginx -t
systemctl status nginx
```

### 数据库连接失败

```bash
# 检查数据库是否运行
docker compose ps postgres
# or
systemctl status postgresql

# 测试连接
psql -U sport -d vsc_ds_sport -h 127.0.0.1

# 检查连接池是否耗尽
SELECT count(*) FROM pg_stat_activity;
```

### 500 内部错误

```bash
# 查看应用日志
pm2 logs vsc-ds-sport --lines 50
# or
docker compose logs app --tail 50

# 常见原因：
# 1. 数据库迁移未执行 → npx prisma migrate deploy
# 2. 环境变量未设置 → 检查 .env.local
# 3. Prisma Client 未生成 → npx prisma generate
```

---

## 九、成本估算

| 项目 | 月费用（估算） |
|------|--------------|
| 云服务器 4核4G 40GB SSD | ¥80 - ¥120 |
| 域名（.com） | ¥60/年（分摊 ¥5/月） |
| SSL 证书 | 免费（Let's Encrypt） |
| **合计** | **约 ¥85 - ¥125/月** |

> 以上为国内主流云厂商参考价（阿里云/腾讯云），国外 VPS（如 Hetzner）同配置约 €5-10/月。

---

## 十、未来扩展建议

| 阶段 | 建议变更 |
|------|---------|
| **用户量 50+** | 增加 Redis 缓存热点数据，减少数据库查询 |
| **用户量 500+** | 数据库读写分离，前端接入 CDN，Nginx 负载均衡 |
| **用户量 5000+** | 微服务拆分，Kubernetes 编排，引入消息队列 |
| **需要文件上传** | 接入阿里云 OSS / 腾讯云 COS 对象存储 |
| **需要邮件通知** | 接入 SendGrid / 阿里云邮件推送 |
| **需要监控告警** | 接入 Sentry（错误监控）+ Prometheus + Grafana（性能监控） |

---

*文档版本: v1.0 · 最后更新: 2026-06-10*
