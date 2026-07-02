# Dockerfile
# ============
# 第一阶段：构建
# ============
FROM node:22-alpine AS builder
WORKDIR /app

# 先装依赖（利用 Docker 缓存层，不改 package.json 就不会重复装）
COPY package.json package-lock.json* ./
RUN npm ci

# 复制源码并构建
COPY . .
RUN npm run build

# ============
# 第二阶段：运行
# ============
FROM node:22-alpine AS runner
WORKDIR /app

# 从 builder 阶段复制 standalone 产物（服务端代码 + server.js）
COPY --from=builder /app/.next/standalone ./

# standalone 模式不包含 .next/static 中的前端 JS/CSS 文件，
# 因为 Next.js 假设这些静态资源由 CDN 或反向代理直接 serving。
# 但我们的架构中 Nginx 通过 proxy_pass 转发静态请求给 Node，
# 所以需要手动复制，否则浏览器加载 JS 时返回 404。
COPY --from=builder /app/.next/static ./.next/static

# 复制静态资源（图片、favicon 等）
COPY --from=builder /app/public ./public

# 复制 prisma schema 和迁移文件（容器运行 migrate 时需要）
COPY --from=builder /app/prisma ./prisma

# 补齐 prisma CLI（它在 package.json 的 dependencies 里，
# 但 Next.js standalone 只保留被代码显式 import 的包，
# prisma CLI 是命令行工具，未被任何源码引用，所以被裁剪了。
# npm install 会自动安装它及所有缺失的传递依赖）
RUN npm install prisma@6.19.3

# 重新生成 Prisma Client（关键！）
# 因为 builder 阶段生成的 Prisma Client 是 darwin-arm64（本地 Mac），
# 而容器运行在 linux/amd64（Alpine），引擎二进制不兼容。
# 在 runner 阶段（node:22-alpine）执行 prisma generate 会生成正确的
# linux-musl-openssl-3.0.x 引擎二进制。
RUN npx prisma generate

EXPOSE 3000

# 启动：先迁移，再播种系统预设数据，最后启动服务器
# seed 是幂等的（已存在的记录不会重复创建），所以每次部署都可以安全执行
ENTRYPOINT ["sh", "-c", "\
  npx prisma migrate deploy && \
  NODE_ENV=production npx prisma db seed && \
  node server.js \
"]