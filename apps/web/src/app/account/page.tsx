import type { Metadata } from 'next';
import { AccountView } from './account-view';

export const metadata: Metadata = {
  title: 'حساب کاربری',
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-[720px] px-5 py-8">
      <AccountView />
    </div>
  );
}
