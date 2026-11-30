export interface SaleAbonoInfo {
  isManualSale: boolean;
  isAbono: boolean;
  totalPrice: number;
  amountPaid: number;
  remainingBalance: number;
  isFullyPaid: boolean;
  abonoNote: string;
  updatedAt?: string;
}

export interface LockAbonoInfo {
  isAdminLock: boolean;
  hasAbono: boolean;
  abonoAmount: number;
  clientName: string;
  note: string;
}

/**
 * Determines if an order/purchase is a manual admin sale and extracts any Abono (partial payment) metadata.
 * Web gateway sales (Wompi / Mercado Pago) return `isManualSale: false` and cannot be edited as abonos.
 */
export function parseSaleAbono(
  orderId: string | null | undefined,
  paymentRef: string | null | undefined,
  dbTicketPrice: number | null | undefined
): SaleAbonoInfo {
  const id = String(orderId || '').trim();
  const ref = String(paymentRef || '').trim();
  const rawPrice = Number(dbTicketPrice) || 0;

  const isManualSale =
    id.startsWith('ORD-QUICK-') ||
    ref === 'manual-sale' ||
    ref.startsWith('manual-sale|') ||
    ref.startsWith('manual-admin-') ||
    ref === 'manual';

  const abonoMarkerIndex = ref.indexOf('|abono:');
  if (abonoMarkerIndex !== -1) {
    const afterAbono = ref.slice(abonoMarkerIndex + '|abono:'.length);
    const jsonPart = afterAbono.split('|promo:')[0];
    try {
      const parsed = JSON.parse(jsonPart);
      const totalPrice = Number(parsed.totalPrice) > 0 ? Number(parsed.totalPrice) : rawPrice;
      const amountPaid = Math.max(0, Number(parsed.amountPaid) || 0);
      const remainingBalance = Math.max(0, totalPrice - amountPaid);
      const isAbono = Boolean(parsed.isAbono);
      const isFullyPaid = !isAbono || remainingBalance <= 0;

      return {
        isManualSale: true,
        isAbono,
        totalPrice,
        amountPaid: isAbono ? amountPaid : totalPrice,
        remainingBalance: isAbono ? remainingBalance : 0,
        isFullyPaid,
        abonoNote: String(parsed.note || ''),
        updatedAt: parsed.updatedAt || undefined,
      };
    } catch (e) {
      console.warn('[AbonoHelper] Failed to parse sale abono JSON:', e);
    }
  }

  return {
    isManualSale,
    isAbono: false,
    totalPrice: rawPrice,
    amountPaid: rawPrice,
    remainingBalance: 0,
    isFullyPaid: true,
    abonoNote: '',
  };
}

/**
 * Encodes Abono metadata into `payment_ref` for `purchased_tickets`, preserving any `|promo:` metadata.
 */
export function encodeSaleAbonoPaymentRef(
  baseRef: string | null | undefined,
  meta: {
    isAbono: boolean;
    totalPrice: number;
    amountPaid: number;
    note?: string;
  }
): string {
  const fullRef = String(baseRef || 'manual-sale').trim();
  const promoIndex = fullRef.indexOf('|promo:');
  const existingPromoSegment =
    promoIndex !== -1 ? '|promo:' + fullRef.slice(promoIndex + '|promo:'.length).split('|abono:')[0] : '';

  const rawBase = fullRef.split('|abono:')[0].split('|promo:')[0] || 'manual-sale';
  if (!meta.isAbono) {
    return `${rawBase}${existingPromoSegment}`;
  }

  const payload = {
    isAbono: true,
    totalPrice: Math.max(0, Number(meta.totalPrice) || 0),
    amountPaid: Math.max(0, Number(meta.amountPaid) || 0),
    note: meta.note ? String(meta.note).trim() : '',
    updatedAt: new Date().toISOString(),
  };

  return `${rawBase}|abono:${JSON.stringify(payload)}${existingPromoSegment}`;
}

/**
 * Parses `session_token` from `ticket_locks` to determine if it is an Admin lock and whether it has an Abono.
 */
export function parseLockAbono(sessionToken: string | null | undefined): LockAbonoInfo {
  const token = String(sessionToken || '').trim();
  const isAdminLock = token.startsWith('admin');

  if (!isAdminLock) {
    return {
      isAdminLock: false,
      hasAbono: false,
      abonoAmount: 0,
      clientName: '',
      note: '',
    };
  }

  if (token.startsWith('admin_manual:')) {
    const jsonPart = token.slice('admin_manual:'.length);
    try {
      const parsed = JSON.parse(jsonPart);
      const abonoAmount = Math.max(0, Number(parsed.abonoAmount) || 0);
      const hasAbono = Boolean(parsed.hasAbono);
      return {
        isAdminLock: true,
        hasAbono,
        abonoAmount: hasAbono ? abonoAmount : 0,
        clientName: String(parsed.clientName || ''),
        note: String(parsed.note || ''),
      };
    } catch (e) {
      console.warn('[AbonoHelper] Failed to parse lock abono JSON:', e);
    }
  }

  return {
    isAdminLock: true,
    hasAbono: false,
    abonoAmount: 0,
    clientName: '',
    note: '',
  };
}

/**
 * Encodes Admin lock metadata (including optional Abono) into `session_token` for `ticket_locks`.
 * Always starts with `admin_manual:` so `session_token.startsWith('admin')` remains true everywhere.
 */
export function encodeLockAbonoSessionToken(meta?: {
  hasAbono?: boolean;
  abonoAmount?: number;
  clientName?: string;
  note?: string;
}): string {
  const hasAbono = Boolean(meta?.hasAbono);
  const abonoAmount = hasAbono ? Math.max(0, Number(meta?.abonoAmount) || 0) : 0;

  return `admin_manual:${JSON.stringify({
    ts: Date.now(),
    hasAbono,
    abonoAmount,
    clientName: meta?.clientName ? String(meta.clientName).trim() : '',
    note: meta?.note ? String(meta.note).trim() : '',
  })}`;
}
