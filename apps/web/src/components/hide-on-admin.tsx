'use client';

import { usePathname } from 'next/navigation';

/** هدر، فوتر و نوار پایین فروشگاه در پنل مدیر نمایش داده نمی‌شوند */
export function HideOnAdmin({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return null;
  return <>{children}</>;
}
