import type { Metadata } from 'next';
import { TrackForm } from './track-form';

export const metadata: Metadata = {
  title: 'پیگیری سفارش',
  robots: { index: false, follow: true },
};

export default function TrackPage() {
  return (
    <div className="mx-auto max-w-sm px-5 py-10">
      <h1 className="mb-1 text-[24px] font-bold">پیگیری سفارش</h1>
      <p className="mb-6 text-[14px] text-[color:var(--color-muted-foreground)]">بدون ورود؛ فقط کد سفارش و موبایلی که با آن خرید کردید.</p>
      <TrackForm />
    </div>
  );
}
