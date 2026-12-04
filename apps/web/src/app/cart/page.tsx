import type { Metadata } from 'next';
import { CartView } from './cart-view';

export const metadata: Metadata = {
  title: 'سبد خرید',
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <div className="mx-auto max-w-[880px] px-5 py-10">
      <h1 className="mb-6 text-[clamp(24px,3.4vw,30px)] font-bold">سبد خرید</h1>
      <CartView />
    </div>
  );
}
