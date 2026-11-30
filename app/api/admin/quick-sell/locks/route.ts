import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { validateSession } from '@/lib/authStore';
import { getDynamicTickets } from '@/lib/tickets';
import { getActiveEdition, getEditionLockExpiration } from '@/lib/editions';
import { parseLockAbono, encodeLockAbonoSessionToken } from '@/lib/abonoHelper';

export const revalidate = 0;

// GET: Fetch all active locks and current status of all tickets/beds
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

    const activeEdition = await getActiveEdition();
    const allTickets = await getDynamicTickets(undefined, true, true);
    const ticketMap = new Map(allTickets.map((t) => [t.id, t]));

    // 1. Clean expired locks first
    await supabase
      .from('ticket_locks')
      .delete()
      .eq('status', 'locked')
      .lt('expires_at', new Date().toISOString());

    // 2. Fetch active locks from DB
    const { data: locks, error: locksError } = await supabase
      .from('ticket_locks')
      .select('*')
      .eq('status', 'locked')
      .gt('expires_at', new Date().toISOString());

    if (locksError) {
      console.error('[Admin Locks API] Error fetching locks:', locksError);
      return NextResponse.json({ error: 'Error al consultar bloqueos' }, { status: 500 });
    }

    // 3. Fetch paid purchased tickets for current active edition
    const { data: purchases, error: purError } = await supabase
      .from('purchased_tickets')
      .select('*')
      .in('status', ['paid', 'used'])
      .eq('edition_slug', activeEdition.slug);

    if (purError) {
      console.error('[Admin Locks API] Error fetching purchases:', purError);
      return NextResponse.json({ error: 'Error al consultar compras' }, { status: 500 });
    }

    const formattedLocks = (locks || []).map((l: any) => {
      const abonoInfo = parseLockAbono(l.session_token);
      const tk = ticketMap.get(l.ticket_id);
      const totalPrice = tk ? Number(tk.price) || 0 : 0;
      const remainingBalance = Math.max(0, totalPrice - abonoInfo.abonoAmount);

      return {
        lockKey: l.lock_key,
        ticketId: l.ticket_id,
        ticketName: tk?.name || l.ticket_id,
        ticketNumber: tk?.number || 0,
        zone: tk?.zone || 'general',
        ticketPrice: totalPrice,
        sessionToken: l.session_token,
        quantity: l.quantity,
        status: l.status,
        expiresAt: l.expires_at,
        isAdminLock: abonoInfo.isAdminLock,
        hasAbono: abonoInfo.hasAbono,
        abonoAmount: abonoInfo.abonoAmount,
        remainingBalance,
        clientName: abonoInfo.clientName,
        note: abonoInfo.note,
      };
    });

    const formattedPurchases = (purchases || []).map((p: any) => ({
      orderId: p.order_id,
      ticketId: p.ticket_id,
      ticketName: p.ticket_name,
      ticketNumber: p.ticket_number,
      zone: p.zone,
      buyerName: p.buyer_name,
      buyerEmail: p.buyer_email,
      buyerPhone: p.buyer_phone,
      createdAt: p.created_at,
      editionSlug: p.edition_slug,
    }));

    return NextResponse.json({
      success: true,
      activeEdition,
      locks: formattedLocks,
      purchases: formattedPurchases,
    });
  } catch (error) {
    console.error('[Admin Locks API] GET Exception:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

// POST: Lock, Unlock, or Update Abono on a locked ticket/cama
export async function POST(req: NextRequest) {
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
      action,
      ticketId,
      durationHours = 24,
      quantity = 1,
      hasAbono = false,
      abonoAmount = 0,
      clientName = '',
      note = '',
    } = body;

    if (!ticketId || !action) {
      return NextResponse.json({ error: 'Campos requeridos: action, ticketId' }, { status: 400 });
    }

    const activeEdition = await getActiveEdition();
    const tickets = await getDynamicTickets(undefined, true, true);
    const ticket = tickets.find((t) => t.id === ticketId);
    const lockKey = (ticket && ticket.stock !== undefined) ? `${ticketId}_admin_manual` : ticketId;

    if (action === 'lock' || action === 'update_abono') {
      // 1. Check if already sold in active edition
      const { data: purchaseRows } = await supabase
        .from('purchased_tickets')
        .select('order_id, buyer_name')
        .eq('ticket_id', ticketId)
        .in('status', ['paid', 'used'])
        .eq('edition_slug', activeEdition.slug)
        .limit(1);

      const purchase = purchaseRows && purchaseRows.length > 0 ? purchaseRows[0] : null;
      if (purchase) {
        return NextResponse.json(
          { error: `No se puede bloquear: la entrada/mesa ya fue vendida en ${activeEdition.name} a ${purchase.buyer_name || 'un cliente'} (Orden: ${purchase.order_id}).` },
          { status: 409 }
        );
      }

      const dynamicExp = getEditionLockExpiration(activeEdition);
      const expiresAt = body.expiresAtISO || dynamicExp;
      const parsedAbonoAmount = Math.max(0, Number(abonoAmount) || 0);
      const effectiveHasAbono = Boolean(hasAbono && parsedAbonoAmount > 0);

      const encodedSessionToken = encodeLockAbonoSessionToken({
        hasAbono: effectiveHasAbono,
        abonoAmount: parsedAbonoAmount,
        clientName,
        note,
      });

      const { error: upsertError } = await supabase
        .from('ticket_locks')
        .upsert({
          lock_key: lockKey,
          ticket_id: ticketId,
          session_token: encodedSessionToken,
          quantity: quantity || 1,
          status: 'locked',
          expires_at: expiresAt,
        });

      if (upsertError) {
        console.error('[Admin Locks API] Error upserting lock:', upsertError);
        return NextResponse.json({ error: 'Error al registrar el bloqueo en base de datos' }, { status: 500 });
      }

      const abonoMsg = effectiveHasAbono
        ? ` con abono de $${parsedAbonoAmount.toLocaleString('es-CO')} COP`
        : '';

      return NextResponse.json({
        success: true,
        message:
          action === 'update_abono'
            ? `Abono del bloqueo actualizado para ${ticket?.name || ticketId}${abonoMsg}.`
            : `La entrada/cama ${ticket?.name || ticketId} ha sido BLOQUEADA exitosamente por el Staff${abonoMsg}.`,
        lockKey,
        ticketId,
        expiresAt,
        hasAbono: effectiveHasAbono,
        abonoAmount: parsedAbonoAmount,
      });

    } else if (action === 'unlock') {
      // 1. Delete lock from database
      const { error: deleteError } = await supabase
        .from('ticket_locks')
        .delete()
        .or(`lock_key.eq.${lockKey},ticket_id.eq.${ticketId}`);

      if (deleteError) {
        console.error('[Admin Locks API] Error deleting lock:', deleteError);
        return NextResponse.json({ error: 'Error al desbloquear la entrada/cama' }, { status: 500 });
      }

      // 2. Reset available = true in boleteria_mesas for table/bed
      await supabase
        .from('boleteria_mesas')
        .update({ available: true })
        .eq('id', ticketId);

      // 3. Remove purchase record from purchased_tickets for active edition
      await supabase
        .from('purchased_tickets')
        .delete()
        .eq('ticket_id', ticketId)
        .eq('edition_slug', activeEdition.slug);

      // 4. Remove order from orders for active edition
      await supabase
        .from('orders')
        .delete()
        .eq('ticket_id', ticketId)
        .eq('edition_slug', activeEdition.slug);

      return NextResponse.json({
        success: true,
        message: `La entrada/cama ${ticket?.name || ticketId} ha sido LIBERADA y vuelve a estar disponible.`,
        ticketId,
      });

    } else {
      return NextResponse.json({ error: 'Acción no válida. Use "lock", "update_abono" o "unlock".' }, { status: 400 });
    }
  } catch (error) {
    console.error('[Admin Locks API] POST Exception:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
