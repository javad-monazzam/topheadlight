import fs from 'node:fs';
import path from 'node:path';

// ریشه‌ی مونوریپو: اولین پوشه‌ی بالادستی که package.json آن workspaces دارد.
function findRepoRoot(start: string): string | null {
  let dir = start;
  while (true) {
    const pkg = path.join(dir, 'package.json');
    if (fs.existsSync(pkg)) {
      try {
        if (JSON.parse(fs.readFileSync(pkg, 'utf8')).workspaces) return dir;
      } catch {}
    }
    const up = path.dirname(dir);
    if (up === dir) return null;
    dir = up;
  }
}

/**
 * آدرس اتصال Postgres.
 * اگر DATABASE_URL در محیط نباشد، .env ریشه‌ی ریپو خوانده می‌شود — مهم برای Nest
 * که @th/db را پیش از ConfigModule بارگذاری می‌کند، و برای seed و drizzle-kit.
 */
export function databaseUrl(): string {
  if (!process.env.DATABASE_URL) {
    const root = findRepoRoot(process.cwd());
    const envFile = root && path.join(root, '.env');
    if (envFile && fs.existsSync(envFile)) process.loadEnvFile(envFile);
  }
  const url = process.env.DATABASE_URL;
  if (!url || !/^postgres(ql)?:\/\//.test(url)) {
    throw new Error(
      'DATABASE_URL باید آدرس Postgres باشد، مثلاً postgres://user:pass@localhost:5432/topheadlight',
    );
  }
  return url;
}
