import type { NextConfig } from "next";

let nextConfig: NextConfig = {
  // 输出 standalone 模式，大幅减小部署体积
  output: 'standalone',

  experimental: {
    inlineCss: true,
  },
};

// 包体积分析：ANALYZE=true npm run build
if (process.env.ANALYZE === 'true') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const withBundleAnalyzer = require('@next/bundle-analyzer')({
    enabled: true,
  });
  nextConfig = withBundleAnalyzer(nextConfig);
}

export default nextConfig;
