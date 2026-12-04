'use client';

import { useEffect } from 'react';
import { cart } from '@/lib/cart';
import { rememberOrder } from '@/lib/customer';

/** تا صفحه‌ی سفارش بدون پرسیدن دوباره‌ی موبایل باز شود */
export function RememberOrder({ code, phone }: { code: string; phone: string }) {
  useEffect(() => rememberOrder(code, phone), [code, phone]);
  return null;
}

/** سبد خرید فقط پس از پرداخت موفق پاک شود؛ در صورت انصراف، کالاها در سبد می‌مانند */
export function ClearCartOnSuccess() {
  useEffect(() => {
    cart.clear();
  }, []);
  return null;
}
