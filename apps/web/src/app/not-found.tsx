import Link from 'next/link';
import { BulbIcon } from '@/components/ui';

export default function NotFound() {
  return (
    <section className="grid min-h-[60vh] place-items-center px-5 py-16 text-center">
      <div>
        <div className="relative mx-auto mb-6 grid size-40 place-items-center rounded-full bg-[color:var(--color-night)]">
          <span aria-hidden="true" className="mono absolute -top-2 -left-3 rounded-full bg-[color:var(--color-accent)] px-3 py-1 text-[13px] font-bold text-white">404</span>
          <span className="opacity-60 grayscale">
            <BulbIcon size={96} />
          </span>
        </div>
        <h1 className="mb-3 text-[clamp(26px,4vw,34px)] font-black">این صفحه خاموش است</h1>
        <p className="mb-8 text-[15px] text-[color:var(--color-muted-foreground)]">
          شاید آدرس عوض شده یا کالا از فروش خارج شده است.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/headlights" className="inline-flex min-h-12 items-center rounded-full bg-[color:var(--color-accent)] px-7 font-bold text-white transition-colors hover:bg-[color:var(--color-accent-strong)]">
            دیدن هدلایت‌ها
          </Link>
          <Link href="/" className="inline-flex min-h-12 items-center rounded-full bg-white/[0.06] px-7 font-bold text-white ring-1 ring-white/15 transition-colors hover:bg-white/[0.12]">
            صفحه اصلی
          </Link>
        </div>
      </div>
    </section>
  );
}
