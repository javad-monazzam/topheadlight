import fs from 'node:fs';
import path from 'node:path';

/**
 * پوشه‌ی فایل‌های آپلودی.
 * Docker: /app/uploads (ولوم ./uploads در docker-compose). محلی: uploads/ در ریشه‌ی ریپو.
 */
export const UPLOAD_DIR = path.resolve(
  process.cwd(),
  process.env.UPLOAD_DIR ?? (fs.existsSync(path.resolve(process.cwd(), '../../package.json')) ? '../../uploads' : 'uploads'),
);

/** نوع واقعی فایل از روی بایت‌های اول — به mimetype ارسالی مرورگر اعتماد نمی‌کنیم */
export function sniffImage(buf: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}
