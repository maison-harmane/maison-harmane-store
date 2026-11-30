import type { CustomerInfo, OrderRecord } from '../types/store';

const CUSTOMER_MEMORY_KEY = 'mh_returning_customer_v1';
const RECENT_ORDERS_KEY = 'mh_recent_orders_v1';

export interface SavedCustomerMemory {
  name: string;
  phone: string;
  city: string;
  address: string;
  savedAt: string;
}

export interface SavedRecentOrder {
  id: string;
  date: string;
  total: number;
  items: OrderRecord['items'];
}

export function loadCustomerMemory(): SavedCustomerMemory | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CUSTOMER_MEMORY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedCustomerMemory>;
    if (
      typeof parsed.name === 'string' &&
      typeof parsed.phone === 'string' &&
      (parsed.name.trim() || parsed.phone.trim())
    ) {
      return {
        name: parsed.name.trim(),
        phone: parsed.phone.trim(),
        city: typeof parsed.city === 'string' ? parsed.city.trim() : '',
        address: typeof parsed.address === 'string' ? parsed.address.trim() : '',
        savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCustomerMemory(customer: CustomerInfo): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: SavedCustomerMemory = {
      name: customer.name.trim().slice(0, 120),
      phone: customer.phone.trim().slice(0, 25),
      city: customer.city.trim().slice(0, 80),
      address: customer.address.trim().slice(0, 300),
      savedAt: new Date().toISOString().slice(0, 10),
    };
    window.localStorage.setItem(CUSTOMER_MEMORY_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearCustomerMemory(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CUSTOMER_MEMORY_KEY);
  } catch {
    // Ignore
  }
}

export function loadRecentOrdersMemory(): SavedRecentOrder[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is SavedRecentOrder =>
          Boolean(entry) &&
          typeof entry.id === 'string' &&
          Array.isArray(entry.items)
      )
      .slice(0, 5);
  } catch {
    return [];
  }
}

export function saveRecentOrderMemory(order: OrderRecord): SavedRecentOrder[] {
  const existing = loadRecentOrdersMemory().filter((o) => o.id !== order.id);
  const nextEntry: SavedRecentOrder = {
    id: order.id,
    date: order.date,
    total: order.total,
    items: order.items,
  };
  const next = [nextEntry, ...existing].slice(0, 5);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  return next;
}
