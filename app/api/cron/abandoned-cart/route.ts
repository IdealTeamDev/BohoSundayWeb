import { NextRequest, NextResponse } from 'next/server';
import { processAbandonedCarts } from '@/lib/abandonedCart';
import { sendAbandonedCartEmail, sendPaymentFailedRecoveryEmail } from '@/lib/emailService';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const testEmail = searchParams.get('testEmail');
    const testLang = (searchParams.get('lang') || 'es').toLowerCase();
    const testType = (searchParams.get('type') || 'abandoned').toLowerCase();
    const testGateway = (searchParams.get('gateway') || 'wompi').toLowerCase();

    if (testEmail) {
      if (testType === 'payment_failed' || testType === 'failed') {
        await sendPaymentFailedRecoveryEmail({
          email: testEmail,
          buyerName: searchParams.get('name') || 'Cliente Prueba',
          ticketName: searchParams.get('ticket') || 'OASIS #6',
          orderId: searchParams.get('orderId') || 'ORD-OASIS-6-PRUEBA',
          paymentMethod: testGateway === 'mercadopago' ? 'mercadopago' : 'wompi',
          locale: testLang === 'en' ? 'en' : 'es',
        });

        return NextResponse.json({
          success: true,
          message: `Correo de prueba de pago fallido (${testGateway}) enviado a ${testEmail}`,
          recipient: testEmail,
          language: testLang,
          type: 'payment_failed',
          gateway: testGateway,
          sentAt: new Date().toISOString(),
        });
      }

      await sendAbandonedCartEmail({
        email: testEmail,
        locale: testLang === 'en' ? 'en' : 'es',
      });

      return NextResponse.json({
        success: true,
        message: `Correo de prueba de carrito abandonado enviado a ${testEmail}`,
        recipient: testEmail,
        language: testLang,
        type: 'abandoned',
        sentAt: new Date().toISOString(),
      });
    }

    const result = await processAbandonedCarts(true);

    return NextResponse.json({
      success: true,
      message: 'Barrido de carritos abandonados ejecutado correctamente.',
      ...result,
      checkedAt: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('[AbandonedCart Cron] 🚨 Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Error ejecutando barrido de carritos abandonados.',
        details: error?.message || String(error),
      },
      { status: 500 }
    );
  }
}
