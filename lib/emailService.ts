import nodemailer from 'nodemailer';
import crypto from 'crypto';
import { getDynamicTickets } from '@/lib/tickets';
import type { BuyerInfo } from '@/types/checkout';
import type { OrderDetail } from './orderStore';

interface SendMailParams {
  ticketId: string;
  orderId: string;
  buyerInfo: BuyerInfo;
  quantity?: number;
}

// ==========================================
// CÓDIGO HTML CONFIRMACIÓN RESERVA EN INGLÉS (EMAILIFY FIGMA)
// ==========================================
export const EMAIL_HTML_EN = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="format-detection" content="telephone=no,date=no,address=no,email=no,url=no">
  <meta name="color-scheme" content="light only">
  <meta name="supported-color-schemes" content="light only">
  <title>Email</title>
  <style type="text/css">
    :root {
      color-scheme: light only;
      supported-color-schemes: light only;
    }
    html,body{margin:0!important;padding:0!important;width:100%!important;background:#f4f4f4;}
    table,td{border-collapse:collapse!important;mso-table-lspace:0pt!important;mso-table-rspace:0pt!important;}
    img{-ms-interpolation-mode:bicubic;}
    .emailify-desktop{display:none;max-height:0;overflow:hidden;mso-hide:all;}
    .emailify-mobile{display:table;width:100%;max-height:none;overflow:visible;}
    .emailify-mobile img,.emailify-fluid img{width:100%!important;max-width:100%!important;height:auto!important;}
    @media only screen and (min-width:601px){
      .emailify-desktop{display:table!important;width:100%!important;max-height:none!important;overflow:visible!important;}
      .emailify-mobile{display:none!important;max-height:0!important;overflow:hidden!important;mso-hide:all!important;}
    }
  </style>
  <!--[if mso]>
  <style type="text/css">
    .emailify-desktop{display:table!important;width:100%!important;max-height:none!important;overflow:visible!important;}
    .emailify-mobile{display:none!important;max-height:0!important;overflow:hidden!important;mso-hide:all!important;}
  </style>
  <![endif]-->
</head>
<body style="margin:0;padding:0;background-color:#f4f4f4;">
  <center style="width:100%;background-color:#f4f4f4;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background-color:#f4f4f4;border-collapse:collapse;"><tr><td align="center" style="padding:0;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;border-collapse:collapse;"><tr><td align="center" style="padding:0;">
        <table role="presentation" class="emailify-fluid" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt;"><tr><td style="padding:0;line-height:0;font-size:0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;table-layout:fixed;"><tr><td width="600" style="width:100.0000%;padding:0;line-height:0;font-size:0;vertical-align:top;cursor:default!important;"><span role="presentation" aria-hidden="true" style="display:block;line-height:0;font-size:0;cursor:default!important;"><!--[if !mso]><!--><div style="max-height:0;max-width:600px;line-height:0;font-size:0;mso-hide:all;"><div style="max-width:600px;padding-bottom:162.1667%;opacity:0;line-height:0;font-size:0;" role="presentation" aria-hidden="true">&nbsp;</div></div><!--<![endif]--><img src="https://emailify-assets.santiago-5d0.workers.dev/campaigns/figma-mwyzycotgpqgoehslv-4001662/8f889a737d75bcd5faedf867ca4d9ad9.jpg" width="600" height="973" border="0" draggable="false" role="presentation" alt="✉️ Mailing Confirmación reserva EN" style="display:block;width:100%;max-width:600px;height:auto;margin:0;padding:0;border:0;outline:none;text-decoration:none;pointer-events:none!important;cursor:default!important;" /></span></td></tr></table></td></tr></table>
      </td></tr></table>
      <table role="presentation" align="center" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;border-collapse:collapse;background-color:transparent;"><tr><td height="20" aria-hidden="true" style="height:20px;line-height:20px;font-size:0;background-color:transparent;">&nbsp;</td></tr></table>
    </td></tr></table>
  </center>
</body>
</html>`;

// ==========================================
// CÓDIGO HTML CONFIRMACIÓN RESERVA EN ESPAÑOL (EMAILIFY FIGMA)
// ==========================================
export const EMAIL_HTML_ES = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="format-detection" content="telephone=no,date=no,address=no,email=no,url=no">
  <meta name="color-scheme" content="light only">
  <meta name="supported-color-schemes" content="light only">
  <title>Email</title>
  <style type="text/css">
    :root {
      color-scheme: light only;
      supported-color-schemes: light only;
    }
    html,body{margin:0!important;padding:0!important;width:100%!important;background:#f4f4f4;}
    table,td{border-collapse:collapse!important;mso-table-lspace:0pt!important;mso-table-rspace:0pt!important;}
    img{-ms-interpolation-mode:bicubic;}
    .emailify-desktop{display:none;max-height:0;overflow:hidden;mso-hide:all;}
    .emailify-mobile{display:table;width:100%;max-height:none;overflow:visible;}
    .emailify-mobile img,.emailify-fluid img{width:100%!important;max-width:100%!important;height:auto!important;}
    @media only screen and (min-width:601px){
      .emailify-desktop{display:table!important;width:100%!important;max-height:none!important;overflow:visible!important;}
      .emailify-mobile{display:none!important;max-height:0!important;overflow:hidden!important;mso-hide:all!important;}
    }
  </style>
  <!--[if mso]>
  <style type="text/css">
    .emailify-desktop{display:table!important;width:100%!important;max-height:none!important;overflow:visible!important;}
    .emailify-mobile{display:none!important;max-height:0!important;overflow:hidden!important;mso-hide:all!important;}
  </style>
  <![endif]-->
</head>
<body style="margin:0;padding:0;background-color:#f4f4f4;">
  <center style="width:100%;background-color:#f4f4f4;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background-color:#f4f4f4;border-collapse:collapse;"><tr><td align="center" style="padding:0;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;border-collapse:collapse;"><tr><td align="center" style="padding:0;">
        <table role="presentation" class="emailify-fluid" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt;"><tr><td style="padding:0;line-height:0;font-size:0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;table-layout:fixed;"><tr><td width="600" style="width:100.0000%;padding:0;line-height:0;font-size:0;vertical-align:top;cursor:default!important;"><span role="presentation" aria-hidden="true" style="display:block;line-height:0;font-size:0;cursor:default!important;"><!--[if !mso]><!--><div style="max-height:0;max-width:600px;line-height:0;font-size:0;mso-hide:all;"><div style="max-width:600px;padding-bottom:162.0000%;opacity:0;line-height:0;font-size:0;" role="presentation" aria-hidden="true">&nbsp;</div></div><!--<![endif]--><img src="https://emailify-assets.santiago-5d0.workers.dev/campaigns/figma-mwyzycotgpqgoehslv-200851/c4d3cf17bad7825a733621159a39ee29.jpg" width="600" height="972" border="0" draggable="false" role="presentation" alt="✉️ Mailing Confirmación reserva ES" style="display:block;width:100%;max-width:600px;height:auto;margin:0;padding:0;border:0;outline:none;text-decoration:none;pointer-events:none!important;cursor:default!important;" /></span></td></tr></table></td></tr></table>
      </td></tr></table>
      <table role="presentation" align="center" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;border-collapse:collapse;background-color:transparent;"><tr><td height="20" aria-hidden="true" style="height:20px;line-height:20px;font-size:0;background-color:transparent;">&nbsp;</td></tr></table>
    </td></tr></table>
  </center>
</body>
</html>`;

// ==========================================
// CÓDIGO HTML RECUPERACIÓN CARRITO ABANDONADO EN ESPAÑOL (EMAILIFY FIGMA)
// ==========================================
export const ABANDONED_CART_HTML_ES = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="format-detection" content="telephone=no,date=no,address=no,email=no,url=no">
  <meta name="color-scheme" content="light only">
  <meta name="supported-color-schemes" content="light only">
  <title>Email</title>
  <style type="text/css">
    :root {
      color-scheme: light only;
      supported-color-schemes: light only;
    }
    html,body{margin:0!important;padding:0!important;width:100%!important;background:#f4f4f4;}
    table,td{border-collapse:collapse!important;mso-table-lspace:0pt!important;mso-table-rspace:0pt!important;}
    img{-ms-interpolation-mode:bicubic;}
    .emailify-desktop{display:none;max-height:0;overflow:hidden;mso-hide:all;}
    .emailify-mobile{display:table;width:100%;max-height:none;overflow:visible;}
    .emailify-mobile img,.emailify-fluid img{width:100%!important;max-width:100%!important;height:auto!important;}
    @media only screen and (min-width:601px){
      .emailify-desktop{display:table!important;width:100%!important;max-height:none!important;overflow:visible!important;}
      .emailify-mobile{display:none!important;max-height:0!important;overflow:hidden!important;mso-hide:all!important;}
    }
  </style>
  <!--[if mso]>
  <style type="text/css">
    .emailify-desktop{display:table!important;width:100%!important;max-height:none!important;overflow:visible!important;}
    .emailify-mobile{display:none!important;max-height:0!important;overflow:hidden!important;mso-hide:all!important;}
  </style>
  <![endif]-->
</head>
<body style="margin:0;padding:0;background-color:#f4f4f4;">
  <center style="width:100%;background-color:#f4f4f4;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background-color:#f4f4f4;border-collapse:collapse;"><tr><td align="center" style="padding:0;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;border-collapse:collapse;"><tr><td align="center" style="padding:0;">
        <table role="presentation" class="emailify-fluid" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt;"><tr><td style="padding:0;line-height:0;font-size:0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;table-layout:fixed;"><tr><td width="600" style="width:100.0000%;padding:0;line-height:0;font-size:0;vertical-align:top;cursor:pointer;"><a href="https://api.whatsapp.com/send?phone=573233114995" target="_blank" style="display:block;line-height:0;font-size:0;text-decoration:none;"><img src="https://emailify-assets.santiago-5d0.workers.dev/campaigns/figma-mwyzycotgpqgoehslv-4001761/165142cf6f4e3f1aaedaa189035e83ea.jpg" width="600" height="942" border="0" draggable="false" role="presentation" alt="✉️ Recuperación de carrito abandonado ES" style="display:block;width:100%;max-width:600px;height:auto;margin:0;padding:0;border:0;outline:none;text-decoration:none;pointer-events:auto;cursor:pointer;" /></a></td></tr></table></td></tr></table>
      </td></tr></table>
      <table role="presentation" align="center" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;border-collapse:collapse;background-color:transparent;"><tr><td height="20" aria-hidden="true" style="height:20px;line-height:20px;font-size:0;background-color:transparent;">&nbsp;</td></tr></table>
    </td></tr></table>
  </center>
</body>
</html>`;

// ==========================================
// CÓDIGO HTML RECUPERACIÓN CARRITO ABANDONADO EN INGLÉS (EMAILIFY FIGMA)
// ==========================================
export const ABANDONED_CART_HTML_EN = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="format-detection" content="telephone=no,date=no,address=no,email=no,url=no">
  <meta name="color-scheme" content="light only">
  <meta name="supported-color-schemes" content="light only">
  <title>Email</title>
  <style type="text/css">
    :root {
      color-scheme: light only;
      supported-color-schemes: light only;
    }
    html,body{margin:0!important;padding:0!important;width:100%!important;background:#f4f4f4;}
    table,td{border-collapse:collapse!important;mso-table-lspace:0pt!important;mso-table-rspace:0pt!important;}
    img{-ms-interpolation-mode:bicubic;}
    .emailify-desktop{display:none;max-height:0;overflow:hidden;mso-hide:all;}
    .emailify-mobile{display:table;width:100%;max-height:none;overflow:visible;}
    .emailify-mobile img,.emailify-fluid img{width:100%!important;max-width:100%!important;height:auto!important;}
    @media only screen and (min-width:601px){
      .emailify-desktop{display:table!important;width:100%!important;max-height:none!important;overflow:visible!important;}
      .emailify-mobile{display:none!important;max-height:0!important;overflow:hidden!important;mso-hide:all!important;}
    }
  </style>
  <!--[if mso]>
  <style type="text/css">
    .emailify-desktop{display:table!important;width:100%!important;max-height:none!important;overflow:visible!important;}
    .emailify-mobile{display:none!important;max-height:0!important;overflow:hidden!important;mso-hide:all!important;}
  </style>
  <![endif]-->
</head>
<body style="margin:0;padding:0;background-color:#f4f4f4;">
  <center style="width:100%;background-color:#f4f4f4;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background-color:#f4f4f4;border-collapse:collapse;"><tr><td align="center" style="padding:0;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;border-collapse:collapse;"><tr><td align="center" style="padding:0;">
        <table role="presentation" class="emailify-fluid" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt;"><tr><td style="padding:0;line-height:0;font-size:0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;table-layout:fixed;"><tr><td width="600" style="width:100.0000%;padding:0;line-height:0;font-size:0;vertical-align:top;cursor:pointer;"><a href="https://api.whatsapp.com/send?phone=573233114995" target="_blank" style="display:block;line-height:0;font-size:0;text-decoration:none;"><img src="https://emailify-assets.santiago-5d0.workers.dev/campaigns/figma-mwyzycotgpqgoehslv-4001899/8a0c9ba14af22b41176d4ddf3cf432c2.jpg" width="600" height="942" border="0" draggable="false" role="presentation" alt="✉️ Recuperación de carrito abandonado EN" style="display:block;width:100%;max-width:600px;height:auto;margin:0;padding:0;border:0;outline:none;text-decoration:none;pointer-events:auto;cursor:pointer;" /></a></td></tr></table></td></tr></table>
      </td></tr></table>
      <table role="presentation" align="center" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;border-collapse:collapse;background-color:transparent;"><tr><td height="20" aria-hidden="true" style="height:20px;line-height:20px;font-size:0;background-color:transparent;">&nbsp;</td></tr></table>
    </td></tr></table>
  </center>
</body>
</html>`;

export function createTransport() {
  const host = process.env.SMTP_HOST?.trim();
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS ? process.env.SMTP_PASS.replace(/\s+/g, '').trim() : '';

  if (!host || !user || !pass) {
    console.warn('⚠️ SMTP credentials not fully configured in environment variables. Falling back to test logger.');
    // Return a dummy transport that logs email content
    return {
      sendMail: async (options: any) => {
        console.log(`[TEST EMAIL LOGGER]
To: ${options.to}
Subject: ${options.subject}
HTML content length: ${options.html?.length || 0}
Attachments count: ${options.attachments?.length || 0}
`);
        return { messageId: 'test-message-id' };
      }
    };
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // true for 465, false for other ports
    auth: {
      user,
      pass,
    },
    tls: {
      rejectUnauthorized: false
    }
  });
}

async function fetchQrBuffer(orderId: string, ticketId: string, email: string): Promise<Buffer | null> {
  try {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://bohosunday.com';
    const qrUrl = `${siteUrl.replace(/\/$/, '')}/api/qrs/${orderId}`;
    const qrData = encodeURIComponent(qrUrl);
    const url = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${qrData}`;
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);
    
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Failed to fetch QR code image: ${response.statusText}`);
    }
    
    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } catch (error) {
    console.error('[Email Service] Error fetching QR code buffer:', error);
    return null;
  }
}

/**
 * Sends a confirmation email to the buyer containing the ticket info and access QR code
 */
export async function sendConfirmationEmail({ ticketId, orderId, buyerInfo, quantity = 1 }: SendMailParams) {
  const tickets = await getDynamicTickets(undefined, true, true);
  let ticket = tickets.find((t) => t.id === ticketId || t.id.toLowerCase() === ticketId.toLowerCase());
  
  if (!ticket) {
    console.warn(`[Email Service] ⚠️ Ticket with ID "${ticketId}" not found in dynamic list. Using fallback ticket details.`);
    ticket = {
      id: ticketId,
      name: ticketId.includes('-') ? `Mesa (${ticketId})` : `Entrada (${ticketId})`,
      price: 0,
      zone: 'general' as const,
      number: 0,
      persons: 1,
      currency: 'COP',
      img: '',
      includes: { licor: '', agua: 0, redBull: 0 },
      position: { x: 0, y: 0 },
      available: true
    };
  }

  const qrBuffer = await fetchQrBuffer(orderId, ticketId, buyerInfo.email);

  const transport = createTransport();
  const fromAddress = process.env.EMAIL_FROM || '"Boho Sunday" <reservas@bohosunday.com>';

  const isEnglish = buyerInfo.locale === 'en';

  // Compose Email HTML
  const mailHtml = isEnglish ? EMAIL_HTML_EN : EMAIL_HTML_ES;

  // Attachments definition (Only the QR Code as a downloadable file attachment, no CID/inline required)
  const attachments: any[] = [];

  if (qrBuffer) {
    attachments.push({
      filename: (() => {
        const cleanBuyer = (buyerInfo.name || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_+|_+$/g, '');
        const cleanTicket = (ticket?.name || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_+|_+$/g, '');
        const parts = ['QR', cleanBuyer, cleanTicket].filter(Boolean);
        return `${parts.join('_')}.png`;
      })(),
      content: qrBuffer,
    });
  }

  // Send the actual email
  await transport.sendMail({
    from: fromAddress,
    to: buyerInfo.email,
    subject: isEnglish ? 'Your Boho Sunday reservation is confirmed!' : '¡Tu reserva para Boho Sunday está confirmada!',
    html: mailHtml,
    attachments,
  });
}

const BOHO_WHATSAPP_PHONE = '573233114995';

function escapeHtml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Builds the bilingual Boho Sunday HTML email sent to a buyer when their payment fails
 * on Wompi or Mercado Pago, guiding them to check with their bank/gateway, try the
 * alternative payment method, or reach out via WhatsApp for immediate assistance.
 */
export function buildPaymentFailedRecoveryHtml({
  buyerName,
  ticketName,
  orderId,
  paymentMethod = 'wompi',
  locale,
}: {
  buyerName?: string;
  ticketName?: string;
  orderId?: string;
  paymentMethod?: 'wompi' | 'mercadopago' | string;
  locale?: string;
}): { subject: string; html: string } {
  const isEnglish = (locale || '').toLowerCase() === 'en';
  const isMercadoPago = String(paymentMethod || '').toLowerCase() === 'mercadopago';
  const failedGateway = isMercadoPago ? 'Mercado Pago' : 'Wompi';
  const alternativeGateway = isMercadoPago ? 'Wompi' : 'Mercado Pago';

  const cleanSiteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://bohosunday.com').replace(/\/$/, '');
  const retryUrl = isEnglish ? `${cleanSiteUrl}/en` : cleanSiteUrl;

  const firstName = (buyerName || '').trim().split(/\s+/)[0] || '';
  const safeFirstName = escapeHtml(firstName);
  const safeTicketName = escapeHtml((ticketName || '').trim());
  const safeOrderId = escapeHtml((orderId || '').trim());

  const whatsappText = isEnglish
    ? `Hi Boho Sunday! My payment with ${failedGateway} did not go through${ticketName ? ` for ${ticketName}` : ''}${orderId ? ` (Order: ${orderId})` : ''}. Could you please help me complete my reservation?`
    : `Hola Boho Sunday, mi pago con ${failedGateway} fue rechazado${ticketName ? ` para ${ticketName}` : ''}${orderId ? ` (Orden: ${orderId})` : ''}. ¿Me podrían ayudar a completar mi compra?`;
  const whatsappUrl = `https://api.whatsapp.com/send?phone=${BOHO_WHATSAPP_PHONE}&text=${encodeURIComponent(whatsappText)}`;

  const subject = isEnglish
    ? `Your ${failedGateway} payment couldn't be completed — We can help with your Boho Sunday reservation`
    : `Tu pago con ${failedGateway} no pudo completarse — Te ayudamos con tu reserva en Boho Sunday`;

  const greeting = isEnglish
    ? (safeFirstName ? `Hi <strong>${safeFirstName}</strong>,` : 'Hello,')
    : (safeFirstName ? `Hola <strong>${safeFirstName}</strong>,` : 'Hola,');

  const headline = isEnglish
    ? `Your payment with ${failedGateway} could not be processed`
    : `Tu pago con ${failedGateway} no pudo ser aprobado`;

  const introParagraph = isEnglish
    ? `We noticed that your recent payment attempt through <strong>${failedGateway}</strong> was declined by the payment gateway or your bank, so your reservation could not be confirmed yet.`
    : `Notamos que tu intento de pago a través de <strong>${failedGateway}</strong> fue rechazado por la pasarela de pago o por tu entidad bancaria, por lo que tu reserva aún no pudo confirmarse.`;

  const optionsHeading = isEnglish
    ? 'Here is how you can complete your purchase right away:'
    : 'Puedes finalizar tu compra fácilmente con cualquiera de estas opciones:';

  const option1Title = isEnglish
    ? `1. Check with your bank or ${failedGateway} payment method`
    : `1. Consulta con tu banco o medio de pago (${failedGateway})`;
  const option1Body = isEnglish
    ? 'Verify your available limit, daily online purchase cap, or bank security verification (OTP / 3DS / PSE) and try again.'
    : 'Verifica tu cupo disponible, el tope diario para compras por internet o si tu banco requiere autorizar la transacción (código de seguridad / 3DS / PSE).';

  const option2Title = isEnglish
    ? `2. Try our other payment method: ${alternativeGateway}`
    : `2. Usa el otro método de pago disponible: ${alternativeGateway}`;
  const option2Body = isEnglish
    ? `Return to our website and select <strong>${alternativeGateway}</strong> at checkout to complete your reservation smoothly.`
    : `Vuelve a nuestra página web y selecciona <strong>${alternativeGateway}</strong> al momento de pagar para completar tu reserva sin contratiempos.`;

  const option3Title = isEnglish
    ? '3. Message us on WhatsApp for personal assistance'
    : '3. Escríbenos por WhatsApp y te ayudamos personalmente';
  const option3Body = isEnglish
    ? 'Our reservations team is ready to guide you step by step and help you secure your spot.'
    : 'Nuestro equipo de reservas está disponible para acompañarte paso a paso y ayudarte a asegurar tu reserva.';

  const whatsappCta = isEnglish ? 'Chat with us on WhatsApp' : 'Hablar por WhatsApp';
  const retryCta = isEnglish ? `Try again with ${alternativeGateway}` : `Reintentar con ${alternativeGateway}`;

  const closingNote = isEnglish
    ? 'If you already completed your reservation under a different order, you can safely ignore this message.'
    : 'Si ya lograste completar tu reserva en otro intento, puedes hacer caso omiso a este correo.';

  const orderSummaryBlock =
    safeTicketName || safeOrderId
      ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background-color:#FAF8F5;border:1px solid #DFD6C7;border-radius:10px;margin:0 0 22px 0;">
          <tr>
            <td style="padding:14px 18px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:13px;line-height:1.6;color:#47311F;">
              ${safeTicketName ? `<div style="margin-bottom:${safeOrderId ? '4px' : '0'};"><strong style="color:#686A54;text-transform:uppercase;font-size:11px;letter-spacing:0.6px;">${isEnglish ? 'Selected experience:' : 'Reserva seleccionada:'}</strong><br><span style="font-size:15px;font-weight:700;color:#231E1A;">${safeTicketName}</span></div>` : ''}
              ${safeOrderId ? `<div><strong style="color:#686A54;text-transform:uppercase;font-size:11px;letter-spacing:0.6px;">${isEnglish ? 'Reference:' : 'Referencia:'}</strong> <span style="font-family:monospace;color:#231E1A;">${safeOrderId}</span></div>` : ''}
            </td>
          </tr>
        </table>`
      : '';

  const html = `<!doctype html>
<html lang="${isEnglish ? 'en' : 'es'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="color-scheme" content="light only">
  <meta name="supported-color-schemes" content="light only">
  <title>${escapeHtml(subject)}</title>
  <style type="text/css">
    :root { color-scheme: light only; supported-color-schemes: light only; }
    html,body{margin:0!important;padding:0!important;width:100%!important;background:#F4EFE9;}
    table,td{border-collapse:collapse!important;mso-table-lspace:0pt!important;mso-table-rspace:0pt!important;}
    img{-ms-interpolation-mode:bicubic;border:0;outline:none;text-decoration:none;}
    @media only screen and (max-width:600px){
      .container-pad{padding:24px 20px!important;}
      .cta-btn{display:block!important;width:100%!important;box-sizing:border-box!important;text-align:center!important;}
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#F4EFE9;">
  <center style="width:100%;background-color:#F4EFE9;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background-color:#F4EFE9;">
      <tr>
        <td align="center" style="padding:16px 10px 28px 10px;">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#EAE0CE;border-radius:14px;overflow:hidden;border:1px solid #DFD6C7;">
            <!-- Banner -->
            <tr>
              <td align="center" style="padding:0;line-height:0;font-size:0;background-color:#EAE0CE;">
                <a href="${retryUrl}" target="_blank" style="display:block;text-decoration:none;">
                  <img src="https://res.cloudinary.com/dow0dxajr/image/upload/v1795724723/image_1_1_ujwpxi.png" width="600" alt="Boho Sunday" style="display:block;width:100%;max-width:600px;height:auto;border:0;" />
                </a>
              </td>
            </tr>

            <!-- Main Card Body -->
            <tr>
              <td class="container-pad" style="padding:32px 36px 28px 36px;background-color:#EAE0CE;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background-color:#FFFFFF;border-radius:12px;border:1px solid #E2D9CB;">
                  <tr>
                    <td style="padding:28px 26px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#231E1A;">
                      <p style="margin:0 0 8px 0;font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:#9E9076;">
                        BOHO SUNDAY · ${isEnglish ? 'PAYMENT ASSISTANCE' : 'ASISTENCIA DE PAGO'}
                      </p>
                      <h1 style="margin:0 0 18px 0;font-size:22px;line-height:1.3;font-weight:700;color:#231E1A;">
                        ${headline}
                      </h1>
                      <p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;color:#231E1A;">
                        ${greeting}
                      </p>
                      <p style="margin:0 0 20px 0;font-size:15px;line-height:1.6;color:#47311F;">
                        ${introParagraph}
                      </p>

                      ${orderSummaryBlock}

                      <p style="margin:0 0 14px 0;font-size:14px;font-weight:700;color:#231E1A;">
                        ${optionsHeading}
                      </p>

                      <!-- Option 1 -->
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0 0 10px 0;background-color:#FAF8F5;border-left:4px solid #9E9076;border-radius:6px;">
                        <tr>
                          <td style="padding:12px 14px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.5;color:#47311F;">
                            <strong style="color:#231E1A;">${option1Title}</strong><br>
                            ${option1Body}
                          </td>
                        </tr>
                      </table>

                      <!-- Option 2 -->
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0 0 10px 0;background-color:#FAF8F5;border-left:4px solid #686A54;border-radius:6px;">
                        <tr>
                          <td style="padding:12px 14px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.5;color:#47311F;">
                            <strong style="color:#231E1A;">${option2Title}</strong><br>
                            ${option2Body}
                          </td>
                        </tr>
                      </table>

                      <!-- Option 3 -->
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:0 0 24px 0;background-color:#FAF8F5;border-left:4px solid #25D366;border-radius:6px;">
                        <tr>
                          <td style="padding:12px 14px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.5;color:#47311F;">
                            <strong style="color:#231E1A;">${option3Title}</strong><br>
                            ${option3Body}
                          </td>
                        </tr>
                      </table>

                      <!-- CTAs -->
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;">
                        <tr>
                          <td align="center" style="padding:0 0 10px 0;">
                            <a href="${whatsappUrl}" target="_blank" class="cta-btn" style="display:inline-block;padding:14px 28px;background-color:#686A54;color:#FFFFFF;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:14px;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;text-decoration:none;border-radius:10px;">
                              💬 ${whatsappCta}
                            </a>
                          </td>
                        </tr>
                        <tr>
                          <td align="center" style="padding:2px 0 0 0;">
                            <a href="${retryUrl}" target="_blank" class="cta-btn" style="display:inline-block;padding:12px 26px;background-color:#EAE0CE;color:#231E1A;border:1px solid #9E9076;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;text-decoration:none;border-radius:10px;">
                              ${retryCta}
                            </a>
                          </td>
                        </tr>
                      </table>

                      <p style="margin:22px 0 0 0;font-size:12px;line-height:1.5;color:#7A6F5E;text-align:center;">
                        ${closingNote}
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td align="center" style="padding:22px 20px;background-color:#1E1E1E;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#D9D1C0;">
                <p style="margin:0 0 6px 0;font-size:12px;letter-spacing:6px;text-transform:uppercase;color:#9E9076;">
                  CASA CANDELA
                </p>
                <p style="margin:0 0 12px 0;font-size:12px;line-height:1.5;color:#D9D1C0;">
                  Tafetanes, Vía Antigua a Sopetrán, Antioquia · <a href="https://www.casacandela.co" target="_blank" style="color:#D9D1C0;text-decoration:none;font-weight:700;">www.casacandela.co</a>
                </p>
                <table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td style="padding:0 8px;">
                      <a href="https://www.instagram.com/casacandela.co/" target="_blank">
                        <img src="https://e.hypermatic.com/0feda55cb30db8d1464c2097a3aad4bb.png" width="22" height="22" alt="Instagram" style="display:block;border:0;" />
                      </a>
                    </td>
                    <td style="padding:0 8px;">
                      <a href="https://www.facebook.com/casacandelaco" target="_blank">
                        <img src="https://e.hypermatic.com/9b77b1191ee06a4222b39733471af6ef.png" width="22" height="22" alt="Facebook" style="display:block;border:0;" />
                      </a>
                    </td>
                    <td style="padding:0 8px;">
                      <a href="${whatsappUrl}" target="_blank">
                        <img src="https://e.hypermatic.com/45e79b24e2181becd378fe3ec69a8cce.png" width="22" height="22" alt="WhatsApp" style="display:block;border:0;" />
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </center>
</body>
</html>`;

  return { subject, html };
}

/**
 * Sends a dedicated failed-payment recovery email (e.g. Wompi or Mercado Pago decline)
 * guiding the buyer to check with their bank/gateway, switch to the alternative gateway,
 * or reach out on WhatsApp for assistance.
 */
export async function sendPaymentFailedRecoveryEmail({
  email,
  buyerName,
  ticketName,
  orderId,
  paymentMethod = 'wompi',
  locale,
}: {
  email: string;
  buyerName?: string;
  ticketName?: string;
  orderId?: string;
  paymentMethod?: 'wompi' | 'mercadopago' | string;
  locale?: string;
}) {
  const cleanEmail = (email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    console.warn(`[Email Service] ⚠️ Skipping payment-failed recovery email: invalid email "${cleanEmail}"`);
    return;
  }

  const transport = createTransport();
  const fromAddress = process.env.EMAIL_FROM || '"Boho Sunday" <reservas@bohosunday.com>';
  const { subject, html } = buildPaymentFailedRecoveryHtml({
    buyerName,
    ticketName,
    orderId,
    paymentMethod,
    locale,
  });

  await transport.sendMail({
    from: fromAddress,
    to: cleanEmail,
    subject,
    html,
  });

  console.log(
    `[Email Service] 📩 Payment-failed recovery email (${paymentMethod}, ${(locale || 'es').toUpperCase()}) sent to ${cleanEmail}`
  );
}

/**
 * Sends an abandoned cart / failed payment recovery email to the buyer in ES or EN.
 */
export async function sendAbandonedCartEmail({
  email,
  locale,
}: {
  email: string;
  locale?: string;
}) {
  const cleanEmail = (email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    console.warn(`[Email Service] ⚠️ Skipping abandoned cart email: invalid email "${cleanEmail}"`);
    return;
  }

  const transport = createTransport();
  const fromAddress = process.env.EMAIL_FROM || '"Boho Sunday" <reservas@bohosunday.com>';
  const isEnglish = (locale || '').toLowerCase() === 'en';

  const mailHtml = isEnglish ? ABANDONED_CART_HTML_EN : ABANDONED_CART_HTML_ES;
  const subject = isEnglish
    ? 'Did you run into any issues with your Boho Sunday reservation?'
    : '¿Tuviste algún inconveniente con tu reserva para Boho Sunday?';

  await transport.sendMail({
    from: fromAddress,
    to: cleanEmail,
    subject,
    html: mailHtml,
  });

  console.log(`[Email Service] 📩 Abandoned cart / recovery email (${isEnglish ? 'EN' : 'ES'}) sent to ${cleanEmail}`);
}

export async function sendAdminNotificationEmail(order: OrderDetail, status: 'approved' | 'rejected') {
  try {
    const tickets = await getDynamicTickets(undefined, true, true);
    const ticket = tickets.find((t) => t.id === order.ticketId);

    const ticketName = ticket?.name || 'Boleto/Cama';
    const ticketNumber = ticket?.number || 0;
    const zone = ticket?.zone || 'general';

    // Calculate total capacity (persons per ticket * quantity)
    const basePersons = ticket ? (ticket.stock !== undefined ? 1 : (ticket.persons || 1)) : 1;
    const totalAccesos = basePersons * order.quantity;
    
    // Checksum: unique hash of the order details
    const checksum = crypto
      .createHash('sha256')
      .update(`${order.orderId}-${order.buyerInfo.email}-${order.paymentId || ''}-${status}`)
      .digest('hex')
      .substring(0, 16);

    const jsonStatus = status === 'approved' ? 'paid' : 'failed';

    const orderJson = {
      order_id: order.orderId,
      ticket_id: order.ticketId,
      ticket_name: ticketName,
      ticket_number: ticketNumber,
      zone: zone,
      buyer_name: order.buyerInfo.name,
      buyer_email: order.buyerInfo.email,
      buyer_phone: order.buyerInfo.phone,
      total_accesos: totalAccesos,
      accesos_restantes: totalAccesos,
      status: jsonStatus,
      checksum: checksum,
      payment_method: order.paymentMethod || 'wompi',
      payment_ref: order.paymentId || order.errorDetail || 'N/A',
      error_detail: order.errorDetail || null,
      created_at: new Date(order.createdAt).toISOString(),
      ticket_price: ticket?.price || 0
    };

    const transport = createTransport();
    const fromAddress = process.env.EMAIL_FROM || '"Boho Sunday" <reservas@bohosunday.com>';
    const emailAlejandra = 'alejandra@idealteamcolombia.com, elizabeth@idealteamcolombia.com';
    const emailCoordinacion = 'coordinacionreservas@casacandela.co';

    // Fetch client QR code buffer to attach to the email
    const qrBuffer = await fetchQrBuffer(order.orderId, order.ticketId, order.buyerInfo.email);
    const attachments: any[] = [];
    if (qrBuffer) {
      attachments.push({
        filename: (() => {
          const cleanBuyer = (order.buyerInfo.name || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '_')
            .replace(/^_+|_+$/g, '');
          const cleanTicket = (ticketName || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '_')
            .replace(/^_+|_+$/g, '');
          const parts = ['QR', cleanBuyer, cleanTicket, order.orderId].filter(Boolean);
          return `${parts.join('_')}.png`;
        })(),
        content: qrBuffer,
      });
    }

    const subject = status === 'approved' 
      ? `🟢 Compra EXITOSA - Orden ${order.orderId}`
      : `🔴 Compra FALLIDA - Orden ${order.orderId}`;

    const baseHtmlContent = `
      <div style="font-family: sans-serif; max-width: 600px; margin: auto; border: 1px solid #eee; padding: 20px; border-radius: 10px;">
        <h2 style="color: ${status === 'approved' ? '#2e7d32' : '#c62828'}; border-bottom: 2px solid ${status === 'approved' ? '#2e7d32' : '#c62828'}; padding-bottom: 10px; margin-top: 0;">
          ${status === 'approved' ? '🟢 Nueva Compra Exitosa' : '🔴 Compra Fallida/Rechazada'}
        </h2>
        <p>Se ha registrado una transacción en Boho Sunday:</p>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
          <tr>
            <td style="padding: 8px 0; font-weight: bold; width: 150px;">ID Orden:</td>
            <td style="padding: 8px 0;">${order.orderId}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold;">Cliente:</td>
            <td style="padding: 8px 0;">${order.buyerInfo.name}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold;">Correo:</td>
            <td style="padding: 8px 0;">${order.buyerInfo.email}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold;">Celular:</td>
            <td style="padding: 8px 0;">${order.buyerInfo.phone}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold;">Producto:</td>
            <td style="padding: 8px 0;">${ticketName} (Cant: ${order.quantity})</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold;">Pasarela:</td>
            <td style="padding: 8px 0;">${order.paymentMethod === 'mercadopago' ? 'Mercado Pago' : 'Wompi'}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold;">Referencia Pago:</td>
            <td style="padding: 8px 0; font-family: monospace;">${order.paymentId || order.errorDetail || 'N/A'}</td>
          </tr>
          ${
            status === 'rejected' && order.errorDetail && order.paymentId
              ? `<tr>
            <td style="padding: 8px 0; font-weight: bold;">Detalle Rechazo:</td>
            <td style="padding: 8px 0; font-family: monospace;">${escapeHtml(order.errorDetail)}</td>
          </tr>`
              : ''
          }
        </table>
        ${status === 'approved' ? '<p style="color: #2e7d32; font-weight: bold;">El código QR generado para el cliente ha sido adjuntado a este correo.</p>' : ''}
    `;

    // HTML for Alejandra (with JSON block)
    const htmlWithJson = `
      ${baseHtmlContent}
        <p><strong>JSON de la Compra (para tus registros):</strong></p>
        <pre style="background: #1e1e1e; color: #a9b7c6; padding: 15px; border-radius: 5px; overflow-x: auto; font-family: monospace; font-size: 13px; line-height: 1.5;">${JSON.stringify(orderJson, null, 2)}</pre>
      </div>
    `;

    // HTML for Coordinacion Reservas (without JSON block)
    const htmlWithoutJson = `
      ${baseHtmlContent}
      </div>
    `;

    // Send to Alejandra (with JSON)
    await transport.sendMail({
      from: fromAddress,
      to: emailAlejandra,
      subject: subject,
      html: htmlWithJson,
      attachments,
    });
    console.log(`[Admin Notification] Email with JSON sent successfully to ${emailAlejandra} for Order ${order.orderId} (Status: ${status})`);

    // Send to Coordinacion Reservas (without JSON)
    await transport.sendMail({
      from: fromAddress,
      to: emailCoordinacion,
      subject: subject,
      html: htmlWithoutJson,
      attachments,
    });
    console.log(`[Admin Notification] Email without JSON sent successfully to ${emailCoordinacion} for Order ${order.orderId} (Status: ${status})`);

  } catch (error) {
    console.error(`[Admin Notification] ❌ Error sending admin notification email:`, error);
  }
}

/**
 * Sends a security alert email when admin login attempts exceed limit and get locked out.
 */
export async function sendSecurityAlertEmail({
  username,
  ip,
  attemptsCount,
}: {
  username: string;
  ip?: string;
  attemptsCount: number;
}) {
  try {
    const transport = createTransport();
    const fromAddress = process.env.EMAIL_FROM || '"Boho Sunday Security" <reservas@bohosunday.com>';
    const recipients = [
      'alejandra@idealteamcolombia.com',
      'idealdeveloperweb@gmail.com',
      'idealteamcolombia@gmail.com',
      'elizabeth@idealteamcolombia.com',
    ];

    const timestamp = new Date().toLocaleString('es-CO', {
      timeZone: 'America/Bogota',
      dateStyle: 'full',
      timeStyle: 'medium',
    });

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px; background-color: #ffffff; color: #111827;">
        <div style="text-align: center; padding-bottom: 20px; border-bottom: 2px solid #ef4444;">
          <h1 style="color: #dc2626; margin: 0; font-size: 22px;">🚨 Alerta de Seguridad: Bloqueo de Inicios de Sesión</h1>
          <p style="color: #6b7280; font-size: 14px; margin-top: 4px;">Panel de Administración - Boho Sunday Web</p>
        </div>

        <div style="padding: 20px 0;">
          <p style="font-size: 15px; line-height: 1.5; color: #374151;">
            Se han detectado múltiples intentos fallidos de inicio de sesión en el sistema administrativo de Boho Sunday. El acceso ha sido <strong>bloqueado por 5 minutos</strong> de manera preventiva.
          </p>

          <table style="width: 100%; margin: 20px 0; border-collapse: collapse; background-color: #f9fafb; border-radius: 8px; overflow: hidden;">
            <tr style="border-bottom: 1px solid #e5e7eb;">
              <td style="padding: 12px 16px; font-weight: 600; color: #4b5563; width: 40%;">Usuario Intentado:</td>
              <td style="padding: 12px 16px; font-weight: bold; color: #111827;">${username}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e5e7eb;">
              <td style="padding: 12px 16px; font-weight: 600; color: #4b5563;">Intentos Fallidos:</td>
              <td style="padding: 12px 16px; color: #dc2626; font-weight: bold;">${attemptsCount} intentos consecutivo(s)</td>
            </tr>
            <tr style="border-bottom: 1px solid #e5e7eb;">
              <td style="padding: 12px 16px; font-weight: 600; color: #4b5563;">Dirección IP:</td>
              <td style="padding: 12px 16px; font-family: monospace; color: #111827;">${ip || 'No disponible'}</td>
            </tr>
            <tr>
              <td style="padding: 12px 16px; font-weight: 600; color: #4b5563;">Fecha y Hora:</td>
              <td style="padding: 12px 16px; color: #111827;">${timestamp}</td>
            </tr>
          </table>

          <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 12px 16px; border-radius: 4px; margin-top: 20px;">
            <p style="margin: 0; font-size: 13px; color: #991b1b;">
              <strong>Acción tomada:</strong> Los intentos de inicio de sesión con este usuario/IP quedan suspendidos durante 5 minutos.
            </p>
          </div>
        </div>

        <div style="border-top: 1px solid #e5e7eb; padding-top: 16px; text-align: center; color: #9ca3af; font-size: 12px;">
          Este es un correo automático del sistema de monitoreo de seguridad de Boho Sunday Web.
        </div>
      </div>
    `;

    await transport.sendMail({
      from: fromAddress,
      to: recipients.join(', '),
      subject: `🚨 ALERTA DE SEGURIDAD: Bloqueo de inicio de sesión (${username})`,
      html,
    });

    console.log(`[Security Alert] Security alert email successfully sent to ${recipients.join(', ')} for user: ${username}`);
  } catch (error) {
    console.error(`[Security Alert] ❌ Error sending security alert email:`, error);
  }
}