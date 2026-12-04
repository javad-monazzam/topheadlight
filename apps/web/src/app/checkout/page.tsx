import type { Metadata } from 'next';
import { CheckoutView } from './checkout-view';

export const metadata: Metadata = {
  title: 'ثبت سفارش',
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-[980px] px-5 py-8">
      <h1 className="mb-6 text-[clamp(24px,3.4vw,30px)] font-bold">ثبت سفارش</h1>
      <CheckoutView />
    </div>
  );
}
