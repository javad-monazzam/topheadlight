import { api } from './api';
import { FALLBACK_SHOP, type ShopInfo } from './site';

/** سمت سرور؛ اگر API در دسترس نبود صفحه خراب نشود */
export function getShop(): Promise<ShopInfo> {
  return api<ShopInfo>('/shop', { revalidate: 300 }).catch(() => FALLBACK_SHOP);
}
