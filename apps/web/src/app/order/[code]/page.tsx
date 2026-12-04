import type { Metadata } from 'next';
import { OrderView } from './order-view';

export const metadata: Metadata = {
  title: 'سفارش',
  robots: { index: false, follow: false },
};

export default async function OrderPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return (
    <div className="mx-auto max-w-[720px] px-5 py-8">
      <OrderView code={decodeURIComponent(code)} />
    </div>
  );
}
