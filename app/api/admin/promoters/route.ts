import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { validateSession } from '@/lib/authStore';
import { parseSaleAbono } from '@/lib/abonoHelper';
import {
  getAllPromoters,
  normalizePromoterCode,
  parseSalePromoter,
  dbRowToPromoter,
  type PromoterRecord,
} from '@/lib/promoterHelper';

export const revalidate = 0;

async function verifyAdmin(req: NextRequest) {
  const token = req.headers.get('x-admin-token');
  const secret = process.env.ADMIN_SECRET_TOKEN;
  if (secret && token === secret) return true;
  const user = await validateSession(token);
  return Boolean(user);
}

export async function GET(req: NextRequest) {
  try {
    const isAuthorized = await verifyAdmin(req);
    if (!isAuthorized) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const edition = req.nextUrl.searchParams.get('edition') || 'all';
    const registeredPromoters = await getAllPromoters();

    // Fetch purchased_tickets containing |promo: (or all for edition so we can also cross-reference orders.buyer_info)
    let ptQuery = supabase
      .from('purchased_tickets')
      .select('*')
      .order('created_at', { ascending: false });

    if (edition && edition !== 'all') {
      ptQuery = ptQuery.eq('edition_slug', edition.trim());
    }

    const { data: purchases } = await ptQuery;

    // Also fetch orders that have buyer_info with promoterCode in case any order was approved without |promo: in payment_ref
    let ordQuery = supabase
      .from('orders')
      .select('order_id, buyer_info, status, edition_slug')
      .eq('status', 'approved');

    if (edition && edition !== 'all') {
      ordQuery = ordQuery.eq('edition_slug', edition.trim());
    }

    const { data: approvedOrders } = await ordQuery;
    const orderPromoterMap = new Map<string, { code: string; name: string }>();
    if (approvedOrders) {
      for (const ord of approvedOrders) {
        const bInfo =
          typeof ord.buyer_info === 'string'
            ? (() => {
                try {
                  return JSON.parse(ord.buyer_info);
                } catch {
                  return {};
                }
              })()
            : ord.buyer_info || {};
        const pCode = normalizePromoterCode(bInfo?.promoterCode);
        if (pCode) {
          orderPromoterMap.set(ord.order_id, {
            code: pCode,
            name: String(bInfo?.promoterName || pCode).trim(),
          });
        }
      }
    }

    interface PromoterBuyerSale {
      orderId: string;
      buyerName: string;
      buyerEmail: string;
      buyerPhone: string;
      ticketName: string;
      ticketNumber: number;
      zone: string;
      totalAccesos: number;
      totalPrice: number;
      amountPaid: number;
      isAbono: boolean;
      isManualSale: boolean;
      editionSlug: string;
      editionName: string;
      createdAt: string;
    }

    const statsByCode = new Map<
      string,
      {
        promoter: PromoterRecord;
        salesCount: number;
        ticketsCount: number;
        totalRevenue: number;
        buyers: PromoterBuyerSale[];
      }
    >();

    for (const p of registeredPromoters) {
      statsByCode.set(p.code, {
        promoter: p,
        salesCount: 0,
        ticketsCount: 0,
        totalRevenue: 0,
        buyers: [],
      });
    }

    for (const row of purchases || []) {
      const fromRef = parseSalePromoter(row.payment_ref);
      const fromOrder = orderPromoterMap.get(row.order_id);

      const code = fromRef.hasPromoter ? fromRef.promoterCode : fromOrder?.code || '';
      if (!code) continue;

      const name = fromRef.hasPromoter ? fromRef.promoterName : fromOrder?.name || code;

      if (!statsByCode.has(code)) {
        statsByCode.set(code, {
          promoter: {
            id: `adhoc-${code}`,
            name,
            code,
            phone: '',
            note: 'Detectado por link',
            isActive: true,
          },
          salesCount: 0,
          ticketsCount: 0,
          totalRevenue: 0,
          buyers: [],
        });
      }

      const entry = statsByCode.get(code)!;
      const abonoInfo = parseSaleAbono(row.order_id, row.payment_ref, row.ticket_price);
      const isCourtesy =
        row.ticket_price === 0 ||
        row.ticket_id === 'invitado_anytime' ||
        (row.ticket_name && String(row.ticket_name).toLowerCase().includes('invitado'));

      const effectiveRevenue = isCourtesy ? 0 : abonoInfo.amountPaid;

      entry.salesCount += 1;
      entry.ticketsCount += Number(row.total_accesos) || 1;
      entry.totalRevenue += effectiveRevenue;
      entry.buyers.push({
        orderId: row.order_id,
        buyerName: row.buyer_name || 'Cliente',
        buyerEmail: row.buyer_email || '',
        buyerPhone: row.buyer_phone || '',
        ticketName: row.ticket_name || row.ticket_id,
        ticketNumber: Number(row.ticket_number) || 0,
        zone: row.zone || 'general',
        totalAccesos: Number(row.total_accesos) || 1,
        totalPrice: isCourtesy ? 0 : abonoInfo.totalPrice,
        amountPaid: effectiveRevenue,
        isAbono: abonoInfo.isAbono,
        isManualSale: abonoInfo.isManualSale,
        editionSlug: row.edition_slug || 'entre-soles',
        editionName: row.edition_name || 'Entre Soles',
        createdAt: row.created_at,
      });
    }

    const list = Array.from(statsByCode.values()).map((item) => ({
      ...item.promoter,
      salesCount: item.salesCount,
      ticketsCount: item.ticketsCount,
      totalRevenue: item.totalRevenue,
      buyers: item.buyers,
    }));

    return NextResponse.json({
      success: true,
      promoters: list,
    });
  } catch (error) {
    console.error('[Promoters API] GET Exception:', error);
    return NextResponse.json({ error: 'Error interno al consultar promotores' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const isAuthorized = await verifyAdmin(req);
    if (!isAuthorized) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const cleanName = String(body.name || '').trim();
    const cleanCode = normalizePromoterCode(body.code || cleanName);
    const cleanPhone = String(body.phone || '').trim();
    const cleanNote = String(body.note || '').trim();

    if (!cleanName || !cleanCode) {
      return NextResponse.json(
        { error: 'Debes ingresar el nombre y código del promotor' },
        { status: 400 }
      );
    }

    const dbUsername = `promo:${cleanCode}`;
    const metaJson = JSON.stringify({
      code: cleanCode,
      phone: cleanPhone,
      note: cleanNote,
    });

    const { data, error } = await supabase
      .from('staff_users')
      .insert([
        {
          name: cleanName,
          username: dbUsername,
          pin_hash: metaJson,
          role: 'promoter',
          is_active: true,
        },
      ])
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json(
          { error: `Ya existe un promotor con el código "${cleanCode}"` },
          { status: 400 }
        );
      }
      throw error;
    }

    return NextResponse.json({
      success: true,
      promoter: dbRowToPromoter(data),
    });
  } catch (error) {
    console.error('[Promoters API] POST Exception:', error);
    return NextResponse.json({ error: 'Error al crear el promotor' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const isAuthorized = await verifyAdmin(req);
    if (!isAuthorized) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const id = req.nextUrl.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'ID requerido' }, { status: 400 });
    }

    const { error } = await supabase
      .from('staff_users')
      .delete()
      .eq('id', id)
      .eq('role', 'promoter');

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Promoters API] DELETE Exception:', error);
    return NextResponse.json({ error: 'Error al eliminar promotor' }, { status: 500 });
  }
}
