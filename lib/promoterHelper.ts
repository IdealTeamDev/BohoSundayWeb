import { supabase } from './supabase';

export const PROMOTER_COOKIE_NAME = 'boho_promoter_ref';
export const PROMOTER_STORAGE_KEY = 'boho_promoter_ref';
export const PROMOTER_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export interface PromoterRecord {
  id: string;
  name: string;
  code: string;
  phone: string;
  note: string;
  isActive: boolean;
  createdAt?: string;
}

export interface SalePromoterInfo {
  hasPromoter: boolean;
  promoterCode: string;
  promoterName: string;
}

/**
 * Normalizes a promoter code/slug to a URL-safe lowercase identifier.
 */
export function normalizePromoterCode(raw: string | null | undefined): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Encodes promoter metadata into `payment_ref` while preserving any existing base ref and `|abono:` metadata.
 */
export function encodePromoterPaymentRef(
  currentRef: string | null | undefined,
  promoter?: { code?: string | null; name?: string | null } | null
): string {
  const raw = String(currentRef || 'manual-sale').trim();
  const withoutPromo = raw.split('|promo:')[0];

  const code = normalizePromoterCode(promoter?.code);
  if (!code) {
    return withoutPromo;
  }

  const name = String(promoter?.name || code).trim() || code;
  const payload = JSON.stringify({ code, name });
  return `${withoutPromo}|promo:${payload}`;
}

/**
 * Extracts promoter attribution from `payment_ref` (and optional fallback `buyer_info` JSON).
 */
export function parseSalePromoter(
  paymentRef: string | null | undefined,
  buyerInfo?: any
): SalePromoterInfo {
  const ref = String(paymentRef || '').trim();
  const promoMarkerIndex = ref.indexOf('|promo:');

  if (promoMarkerIndex !== -1) {
    const afterPromo = ref.slice(promoMarkerIndex + '|promo:'.length);
    const jsonPart = afterPromo.split('|abono:')[0];
    try {
      const parsed = JSON.parse(jsonPart);
      const code = normalizePromoterCode(parsed.code);
      const name = String(parsed.name || code).trim();
      if (code) {
        return {
          hasPromoter: true,
          promoterCode: code,
          promoterName: name || code,
        };
      }
    } catch (e) {
      console.warn('[PromoterHelper] Failed to parse promoter JSON from payment_ref:', e);
    }
  }

  if (buyerInfo && typeof buyerInfo === 'object') {
    const code = normalizePromoterCode(buyerInfo.promoterCode);
    const name = String(buyerInfo.promoterName || code).trim();
    if (code) {
      return {
        hasPromoter: true,
        promoterCode: code,
        promoterName: name || code,
      };
    }
  }

  return {
    hasPromoter: false,
    promoterCode: '',
    promoterName: '',
  };
}

/**
 * Converts a `staff_users` row with `role = 'promoter'` into a `PromoterRecord`.
 */
export function dbRowToPromoter(row: any): PromoterRecord {
  const rawUsername = String(row.username || '');
  const fallbackCode = rawUsername.startsWith('promo:')
    ? rawUsername.slice('promo:'.length)
    : rawUsername;

  let meta: any = {};
  try {
    if (row.pin_hash && String(row.pin_hash).startsWith('{')) {
      meta = JSON.parse(row.pin_hash);
    }
  } catch (e) {}

  const code = normalizePromoterCode(meta.code || fallbackCode || row.name);
  return {
    id: row.id,
    name: String(row.name || code).trim(),
    code,
    phone: String(meta.phone || '').trim(),
    note: String(meta.note || '').trim(),
    isActive: row.is_active !== false,
    createdAt: row.created_at || undefined,
  };
}

/**
 * Fetches all registered promoters from Supabase (`staff_users` where `role = 'promoter'`).
 */
export async function getAllPromoters(): Promise<PromoterRecord[]> {
  try {
    const { data, error } = await supabase
      .from('staff_users')
      .select('*')
      .eq('role', 'promoter')
      .order('created_at', { ascending: true });

    if (error || !data) {
      return [];
    }
    return data.map(dbRowToPromoter);
  } catch (e) {
    console.warn('[PromoterHelper] Failed to fetch promoters:', e);
    return [];
  }
}

/**
 * Resolves a promoter code against registered promoters in Supabase.
 * If the code exists in DB, returns its official code & name.
 * If the code is not registered in DB yet, still returns a normalized fallback so attribution is never lost.
 */
export async function resolvePromoterByCode(
  rawCode: string | null | undefined
): Promise<{ code: string; name: string } | null> {
  const code = normalizePromoterCode(rawCode);
  if (!code) return null;

  try {
    const promoters = await getAllPromoters();
    const match = promoters.find((p) => p.code === code);
    if (match) {
      return { code: match.code, name: match.name };
    }
  } catch (e) {}

  // Format fallback name (e.g. "santiago-perez" -> "Santiago Perez")
  const fallbackName = code
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return {
    code,
    name: fallbackName || code,
  };
}
