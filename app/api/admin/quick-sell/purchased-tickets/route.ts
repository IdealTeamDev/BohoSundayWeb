import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { validateSession } from '@/lib/authStore';
import { getAllEditions } from '@/lib/editions';
import { parseSaleAbono, encodeSaleAbonoPaymentRef } from '@/lib/abonoHelper';
import { parseSalePromoter } from '@/lib/promoterHelper';

export const revalidate = 0;

export async function GET(req: NextRequest) {
  try {
    const token = req.headers.get('x-admin-token');
    const secret = process.env.ADMIN_SECRET_TOKEN;
    const isValidLegacy = secret && token === secret;
    const sessionUser = await validateSession(token);

    const queryKey = req.nextUrl.searchParams.get('api_key');
    const isValidQueryKey = secret && queryKey === secret;

    if (!isValidLegacy && !sessionUser && !isValidQueryKey) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = req.nextUrl;
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.max(1, Math.min(200, parseInt(searchParams.get('limit') || '10', 10)));
    const zone = searchParams.get('zone') || 'all';
    const edition = searchParams.get('edition') || 'all';
    const typeFilter = searchParams.get('type') || 'all';
    const q = searchParams.get('search') || searchParams.get('q') || '';

    // Fetch registered editions for selector
    const registeredEditions = await getAllEditions();

    // 1. Fetch available unique zones for filtering selector
    const { data: zoneData } = await supabase
      .from('purchased_tickets')
      .select('zone');
    
    const uniqueZonesSet = new Set<string>();
    if (zoneData) {
      zoneData.forEach((item: any) => {
        if (item.zone) {
          uniqueZonesSet.add(item.zone.trim());
        }
      });
    }
    const availableZones = Array.from(uniqueZonesSet).sort();

    // 2. Main query with pagination and filters
    let queryBuilder = supabase
      .from('purchased_tickets')
      .select('*', { count: 'exact' });

    // Filter by Ticket Type (all, paid, guests, abonos)
    if (typeFilter === 'guests') {
      queryBuilder = queryBuilder.or('ticket_id.eq.invitado_anytime,ticket_id.eq.invitado-anytime,ticket_name.ilike.%invitado%');
    } else if (typeFilter === 'paid') {
      queryBuilder = queryBuilder.neq('ticket_id', 'invitado_anytime')
        .neq('ticket_id', 'invitado-anytime')
        .not('ticket_name', 'ilike', '%invitado%');
    } else if (typeFilter === 'abonos') {
      queryBuilder = queryBuilder.ilike('payment_ref', '%|abono:%');
    }

    // Filter by Zone
    if (zone && zone !== 'all') {
      queryBuilder = queryBuilder.ilike('zone', zone.trim());
    }

    // Filter by Edition
    if (edition && edition !== 'all') {
      queryBuilder = queryBuilder.eq('edition_slug', edition.trim());
    }

    // Filter by Search Query (including payment_ref so searching by promoter name/code works too)
    if (q.trim().length > 0) {
      const searchTerm = `%${q.trim()}%`;
      queryBuilder = queryBuilder.or(
        `order_id.ilike.${searchTerm},buyer_name.ilike.${searchTerm},buyer_email.ilike.${searchTerm},buyer_phone.ilike.${searchTerm},ticket_name.ilike.${searchTerm},ticket_id.ilike.${searchTerm},edition_name.ilike.${searchTerm},payment_ref.ilike.${searchTerm}`
      );
    }

    // Order by created_at desc
    queryBuilder = queryBuilder.order('created_at', { ascending: false });

    // Apply pagination range
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    const { data: purchases, count, error } = await queryBuilder.range(from, to);

    if (error) {
      console.error('[Purchased Tickets API] Database error:', error);
      return NextResponse.json({ error: 'Error al consultar la base de datos' }, { status: 500 });
    }

    const totalRecords = count || 0;
    const totalPages = Math.ceil(totalRecords / limit) || 1;

    const formattedData = (purchases || []).map((p: any) => {
      const abonoInfo = parseSaleAbono(p.order_id, p.payment_ref, p.ticket_price);
      const promoInfo = parseSalePromoter(p.payment_ref);
      return {
        orderId: p.order_id,
        ticketId: p.ticket_id,
        ticketName: p.ticket_name,
        ticketNumber: p.ticket_number,
        zone: p.zone,
        buyerName: p.buyer_name,
        buyerEmail: p.buyer_email,
        buyerPhone: p.buyer_phone,
        totalAccesos: p.total_accesos ?? 0,
        accesosRestantes: p.accesos_restantes ?? 0,
        createdAt: p.created_at,
        status: p.status || 'paid',
        paymentRef: p.payment_ref || '',
        ticketPrice: abonoInfo.totalPrice,
        isManualSale: abonoInfo.isManualSale,
        isAbono: abonoInfo.isAbono,
        totalPrice: abonoInfo.totalPrice,
        amountPaid: abonoInfo.amountPaid,
        remainingBalance: abonoInfo.remainingBalance,
        isFullyPaid: abonoInfo.isFullyPaid,
        abonoNote: abonoInfo.abonoNote,
        hasPromoter: promoInfo.hasPromoter,
        promoterCode: promoInfo.promoterCode,
        promoterName: promoInfo.promoterName,
        language: p.language || 'ES',
        editionSlug: p.edition_slug || 'colombiamoda',
        editionName: p.edition_name || (p.edition_slug === 'entre-soles' ? 'Entre Soles' : 'Colombiamoda'),
      };
    });

    return NextResponse.json({
      success: true,
      data: formattedData,
      pagination: {
        total: totalRecords,
        page,
        limit,
        totalPages,
      },
      zones: availableZones,
      editions: registeredEditions,
    });

  } catch (error) {
    console.error('[Purchased Tickets API] Exception:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

// PATCH: Update Abono / Partial Payment state on a MANUAL ADMIN SALE ONLY
export async function PATCH(req: NextRequest) {
  try {
    const token = req.headers.get('x-admin-token');
    const secret = process.env.ADMIN_SECRET_TOKEN;
    const isValidLegacy = secret && token === secret;
    const sessionUser = await validateSession(token);

    if (!isValidLegacy && !sessionUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const {
      orderId,
      isAbono,
      amountPaid,
      addAmount,
      totalPrice: customTotalPrice,
      markPaidFull = false,
      note,
    } = body;

    if (!orderId) {
      return NextResponse.json({ error: 'orderId es requerido' }, { status: 400 });
    }

    const { data: purchaseRows, error: fetchError } = await supabase
      .from('purchased_tickets')
      .select('*')
      .eq('order_id', orderId)
      .limit(1);

    if (fetchError || !purchaseRows || purchaseRows.length === 0) {
      return NextResponse.json({ error: 'Venta no encontrada en purchased_tickets' }, { status: 404 });
    }

    const purchase = purchaseRows[0];
    const currentAbono = parseSaleAbono(purchase.order_id, purchase.payment_ref, purchase.ticket_price);

    // Business rule: ONLY manual admin sales can be edited as abonos. Web gateway purchases are always paid 100%.
    if (!currentAbono.isManualSale) {
      return NextResponse.json(
        {
          error:
            'Solo se pueden editar abonos en ventas manuales registradas desde el panel de administración. Las compras realizadas desde la web por Wompi o Mercado Pago ya fueron pagadas completas.',
        },
        { status: 403 }
      );
    }

    const effectiveTotalPrice =
      customTotalPrice !== undefined && Number(customTotalPrice) > 0
        ? Number(customTotalPrice)
        : currentAbono.totalPrice || Number(purchase.ticket_price) || 0;

    let nextAmountPaid = currentAbono.amountPaid;
    if (markPaidFull) {
      nextAmountPaid = effectiveTotalPrice;
    } else if (addAmount !== undefined && Number(addAmount) > 0) {
      nextAmountPaid = Math.min(effectiveTotalPrice, currentAbono.amountPaid + Number(addAmount));
    } else if (amountPaid !== undefined) {
      nextAmountPaid = Math.min(effectiveTotalPrice, Math.max(0, Number(amountPaid) || 0));
    }

    const effectiveIsAbono = isAbono !== undefined ? Boolean(isAbono) : true;
    const effectiveNote = note !== undefined ? String(note) : currentAbono.abonoNote;

    const newPaymentRef = encodeSaleAbonoPaymentRef(purchase.payment_ref, {
      isAbono: effectiveIsAbono,
      totalPrice: effectiveTotalPrice,
      amountPaid: effectiveIsAbono ? nextAmountPaid : effectiveTotalPrice,
      note: effectiveNote,
    });

    const { error: updateErr } = await supabase
      .from('purchased_tickets')
      .update({
        payment_ref: newPaymentRef,
        ticket_price: effectiveTotalPrice,
      })
      .eq('order_id', orderId);

    if (updateErr) {
      console.error('[Purchased Tickets API] Error updating abono in purchased_tickets:', updateErr);
      return NextResponse.json({ error: 'Error al actualizar el abono en la base de datos' }, { status: 500 });
    }

    // Also update payment_id in orders table if present
    await supabase
      .from('orders')
      .update({ payment_id: newPaymentRef })
      .eq('order_id', orderId);

    const updatedInfo = parseSaleAbono(orderId, newPaymentRef, effectiveTotalPrice);

    return NextResponse.json({
      success: true,
      message: updatedInfo.isFullyPaid
        ? `La venta ${orderId} (${purchase.buyer_name}) quedó marcada como PAGADA AL 100% ($${effectiveTotalPrice.toLocaleString('es-CO')} COP).`
        : `Abono actualizado para ${purchase.buyer_name} (${purchase.ticket_name} #${purchase.ticket_number || ''}): Abonado $${updatedInfo.amountPaid.toLocaleString('es-CO')} · Saldo pendiente $${updatedInfo.remainingBalance.toLocaleString('es-CO')} COP.`,
      data: updatedInfo,
    });
  } catch (error) {
    console.error('[Purchased Tickets API] PATCH Exception:', error);
    return NextResponse.json({ error: 'Error interno al actualizar el abono' }, { status: 500 });
  }
}

// DELETE: Delete a purchase/order and restore stock or table availability
export async function DELETE(req: NextRequest) {
  try {
    const token = req.headers.get('x-admin-token');
    const secret = process.env.ADMIN_SECRET_TOKEN;
    const isValidLegacy = secret && token === secret;
    const sessionUser = await validateSession(token);

    if (!isValidLegacy && !sessionUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = req.nextUrl;
    const orderId = searchParams.get('orderId');
    const ticketId = searchParams.get('ticketId');

    if (!orderId && !ticketId) {
      return NextResponse.json({ error: 'Se requiere orderId o ticketId' }, { status: 400 });
    }

    let targetTicketId = ticketId || '';
    let targetSessionToken = '';
    let targetBuyerName = '';
    let targetTicketName = '';
    let targetQuantity = 1;

    if (orderId) {
      const [{ data: purchase }, { data: orderRow }] = await Promise.all([
        supabase
          .from('purchased_tickets')
          .select('ticket_id, ticket_name, ticket_number, buyer_name, total_accesos, edition_slug')
          .eq('order_id', orderId)
          .maybeSingle(),
        supabase
          .from('orders')
          .select('ticket_id, session_token, quantity, buyer_info')
          .eq('order_id', orderId)
          .maybeSingle(),
      ]);

      if (purchase) {
        targetTicketId = purchase.ticket_id || targetTicketId;
        targetBuyerName = purchase.buyer_name || '';
        targetTicketName = purchase.ticket_number
          ? `${purchase.ticket_name} #${purchase.ticket_number}`
          : purchase.ticket_name || '';
        targetQuantity = Number(purchase.total_accesos) || 1;
      }
      if (orderRow) {
        targetTicketId = targetTicketId || orderRow.ticket_id || '';
        targetSessionToken = orderRow.session_token || '';
        if (!targetBuyerName && orderRow.buyer_info) {
          const bInfo =
            typeof orderRow.buyer_info === 'string'
              ? (() => {
                  try {
                    return JSON.parse(orderRow.buyer_info);
                  } catch {
                    return {};
                  }
                })()
              : orderRow.buyer_info;
          targetBuyerName = bInfo?.name || '';
        }
      }

      // 1. Delete from purchased_tickets and orders
      await supabase.from('purchased_tickets').delete().eq('order_id', orderId);
      await supabase.from('orders').delete().eq('order_id', orderId);
    }

    const isIndividualTicket = ['early', 'anytime', 'general', 'invitado_anytime', 'invitado-anytime'].includes(
      String(targetTicketId).toLowerCase()
    );

    if (targetTicketId) {
      if (isIndividualTicket) {
        // For individual tickets, stock is dynamically computed from purchased_tickets.
        // Clean up only the specific sold lock for this order's session (never active web checkout locks).
        if (targetSessionToken) {
          await supabase
            .from('ticket_locks')
            .delete()
            .eq('lock_key', `${targetTicketId}_${targetSessionToken}`);
        } else {
          await supabase
            .from('ticket_locks')
            .delete()
            .eq('lock_key', `${targetTicketId}_admin-quick-sell`);
        }
      } else {
        // 2. For tables/beds, release the table lock and restore availability in boleteria_mesas
        await supabase
          .from('ticket_locks')
          .delete()
          .or(`lock_key.eq.${targetTicketId},ticket_id.eq.${targetTicketId}`);

        await supabase
          .from('boleteria_mesas')
          .update({ available: true })
          .eq('id', targetTicketId);
      }
    }

    return NextResponse.json({
      success: true,
      message: isIndividualTicket
        ? `Compra ${orderId} (${targetBuyerName || 'Cliente'}) eliminada. Se restauró el stock de ${targetTicketName || targetTicketId} (+${targetQuantity}).`
        : `Compra ${orderId || targetTicketId} (${targetBuyerName || 'Cliente'}) eliminada. La mesa/cama ${targetTicketName || targetTicketId} quedó disponible nuevamente.`,
    });
  } catch (error) {
    console.error('[Purchased Tickets API] DELETE Exception:', error);
    return NextResponse.json({ error: 'Error interno del servidor al eliminar la compra' }, { status: 500 });
  }
}

