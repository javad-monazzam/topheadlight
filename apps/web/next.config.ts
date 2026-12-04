import type { NextConfig } from 'next';

const config: NextConfig = {
  reactStrictMode: true,
  // خروجی standalone برای Docker روی سرور ایرانی
  output: 'standalone',
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [],
  },
  experimental: { optimizePackageImports: ['@th/db'] },
  poweredByHeader: false,
  // Next فایل‌های public را بدون کش سرو می‌کند؛ فونت‌ها عوض نمی‌شوند پس یک سال کش شوند
  async headers() {
    return [
      {
        source: '/fonts/:file*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
  },
  // فقط در حالت dev: اجازه‌ی باز کردن سایت از گوشی/لپ‌تاپ دیگر در شبکه و از طریق تونل Cloudflare
  allowedDevOrigins: ['192.168.1.103', '192.168.1.2', '*.trycloudflare.com'],
  // مرورگر /api را روی همین دامنه صدا می‌زند و Next به Nest می‌رساند — بدون CORS و بدون باز کردن پورت API
  async rewrites() {
    const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
    return [
      { source: '/api/:path*', destination: `${api}/api/:path*` },
      // عکس‌های آپلودی محصولات
      { source: '/uploads/:path*', destination: `${api}/uploads/:path*` },
    ];
  },
};

export default config;
