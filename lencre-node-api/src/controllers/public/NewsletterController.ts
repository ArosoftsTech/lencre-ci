import { Request, Response } from 'express';
import crypto from 'crypto';
import { supabase } from '../../supabase';
import { sendMail } from '../../utils/mailer';

const EMAIL_REGEX = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

// Limitation de débit simple en mémoire par IP (5 tentatives / 60s)
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 5;
const ipRequests = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (ipRequests.get(ip) || []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (timestamps.length >= RATE_LIMIT_MAX) {
    ipRequests.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  ipRequests.set(ip, timestamps);

  // Nettoyage périodique si la table grandit
  if (ipRequests.size > 1000) {
    for (const [key, list] of ipRequests.entries()) {
      if (list.every((ts) => now - ts >= RATE_LIMIT_WINDOW_MS)) {
        ipRequests.delete(key);
      }
    }
  }
  return false;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildConfirmationEmail(params: { name?: string | null; unsubscribeUrl: string }) {
  const greeting = params.name ? `Bonjour ${params.name},` : 'Bonjour,';
  const safeGreeting = escapeHtml(greeting);
  const safeUnsubUrl = escapeHtml(params.unsubscribeUrl);

  const text = [
    greeting,
    '',
    "Votre abonnement à L'Encre est bien enregistré.",
    "Vous recevrez désormais nos sélections d'actualités et nos éditions directement par e-mail.",
    '',
    `Si vous souhaitez vous désinscrire à tout moment, cliquez sur ce lien : ${params.unsubscribeUrl}`,
    '',
    "— La rédaction de L'Encre (https://lencre.ci)",
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8" /><title>Abonnement L'Encre</title></head>
<body style="margin:0;padding:0;background:#f4f6f8;font-family:Arial,Helvetica,sans-serif;color:#1d3557;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:10px;overflow:hidden;border:1px solid #e5e7eb;">
          <tr>
            <td style="background:#1d3557;padding:20px 28px;border-bottom:4px solid #c1121f;">
              <span style="font-size:22px;font-weight:800;color:#ffffff;letter-spacing:-0.5px;">L&apos;Encre</span>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;font-size:15px;line-height:1.6;color:#333333;">
              <p style="margin:0 0 14px;">${safeGreeting}</p>
              <p style="margin:0 0 14px;font-weight:700;color:#1d3557;">
                Votre abonnement à L&apos;Encre est bien enregistré.
              </p>
              <p style="margin:0 0 22px;">
                Merci pour votre confiance. Vous recevrez désormais nos actualités ivoiriennes, africaines et internationales directement dans votre boîte de réception.
              </p>
              <p style="margin:0 0 20px;">
                <a href="https://lencre.ci" style="display:inline-block;background:#c1121f;color:#ffffff;text-decoration:none;font-weight:700;padding:10px 20px;border-radius:6px;">
                  Lire les dernières actualités
                </a>
              </p>
              <hr style="border:none;border-top:1px solid #eeeeee;margin:24px 0 16px;" />
              <p style="margin:0;font-size:12px;color:#6b7280;">
                Vous pouvez vous désinscrire à tout moment en cliquant sur
                <a href="${safeUnsubUrl}" style="color:#c1121f;">ce lien de désinscription</a>.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject: "Votre abonnement à L'Encre est bien enregistré", text, html };
}

/**
 * POST /api/v1/newsletter/subscribe
 */
export const subscribeNewsletter = async (req: Request, res: Response) => {
  try {
    // Anti-spam : champ piège (honeypot)
    const honeypot = typeof req.body?.website === 'string' ? req.body.website.trim() : '';
    if (honeypot) {
      return res.status(200).json({
        subscribed: true,
        message: 'Merci, votre abonnement est enregistré.',
      });
    }

    const clientIp =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      'unknown';

    if (isRateLimited(clientIp)) {
      return res.status(429).json({
        error: 'Trop de tentatives. Veuillez réessayer dans une minute.',
      });
    }

    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 120) : null;

    if (!rawEmail || rawEmail.length > 255 || !EMAIL_REGEX.test(rawEmail)) {
      return res.status(400).json({
        error: 'Veuillez saisir une adresse e-mail valide.',
      });
    }

    // Vérifier si l'adresse existe déjà
    const { data: existing, error: fetchError } = await supabase
      .from('newsletter_subscribers')
      .select('id, status, unsubscribe_token')
      .eq('email', rawEmail)
      .maybeSingle();

    if (fetchError) {
      console.error('[Newsletter] DB lookup error:', fetchError.message);
      return res.status(503).json({
        error: "Le service d'abonnement est momentanément indisponible (base non initialisée).",
      });
    }

    if (existing && existing.status === 'active') {
      return res.status(200).json({
        subscribed: true,
        already_subscribed: true,
        email_sent: false,
        message: 'Cette adresse e-mail est déjà inscrite à notre newsletter.',
      });
    }

    const token = existing?.unsubscribe_token || crypto.randomBytes(32).toString('hex');
    const nowIso = new Date().toISOString();

    if (existing) {
      const { error: updateError } = await supabase
        .from('newsletter_subscribers')
        .update({
          name: rawName || null,
          status: 'active',
          unsubscribe_token: token,
          subscribed_at: nowIso,
          unsubscribed_at: null,
          updated_at: nowIso,
        })
        .eq('id', existing.id);

      if (updateError) throw updateError;
    } else {
      const { error: insertError } = await supabase.from('newsletter_subscribers').insert([
        {
          email: rawEmail,
          name: rawName || null,
          status: 'active',
          unsubscribe_token: token,
          subscribed_at: nowIso,
          created_at: nowIso,
          updated_at: nowIso,
        },
      ]);

      if (insertError) throw insertError;
    }

    const frontendUrl = (process.env.FRONTEND_URL || process.env.NEXT_PUBLIC_APP_URL || 'https://lencre.ci').replace(/\/$/, '');
    const unsubscribeUrl = `${frontendUrl}/desabonnement?token=${encodeURIComponent(token)}`;
    const emailPayload = buildConfirmationEmail({ name: rawName, unsubscribeUrl });

    const mailResult = await sendMail({
      to: rawEmail,
      ...emailPayload,
    });

    if (!mailResult.configured) {
      console.warn('[Newsletter] Envoi e-mail non configuré (SMTP / RESEND_API_KEY manquant).');
      return res.status(201).json({
        subscribed: true,
        email_sent: false,
        mail_configured: false,
        message: "Votre abonnement est enregistré, mais l'envoi d'e-mails de confirmation n'est pas encore configuré sur le serveur.",
      });
    }

    if (!mailResult.sent) {
      console.error('[Newsletter] Échec envoi e-mail:', mailResult.error);
      return res.status(201).json({
        subscribed: true,
        email_sent: false,
        mail_configured: true,
        message: "Votre abonnement est enregistré, mais l'e-mail de confirmation n'a pas pu être envoyé pour le moment.",
      });
    }

    return res.status(201).json({
      subscribed: true,
      email_sent: true,
      mail_configured: true,
      message: 'Merci, votre abonnement est enregistré. Un e-mail de confirmation vient de vous être envoyé.',
    });
  } catch (error: any) {
    console.error('[Newsletter] subscribe error:', error.message);
    return res.status(500).json({
      error: "Une erreur est survenue lors de l'enregistrement de votre abonnement.",
    });
  }
};

/**
 * GET ou POST /api/v1/newsletter/unsubscribe?token=...
 */
export const unsubscribeNewsletter = async (req: Request, res: Response) => {
  try {
    const token =
      (typeof req.query.token === 'string' && req.query.token.trim()) ||
      (typeof req.body?.token === 'string' && req.body.token.trim()) ||
      '';

    if (!token) {
      return res.status(400).json({ error: 'Jeton de désinscription manquant.' });
    }

    const { data: subscriber, error } = await supabase
      .from('newsletter_subscribers')
      .select('id, status')
      .eq('unsubscribe_token', token)
      .maybeSingle();

    if (error) throw error;
    if (!subscriber) {
      return res.status(404).json({ error: 'Lien de désinscription invalide ou expiré.' });
    }

    if (subscriber.status === 'unsubscribed') {
      return res.json({
        unsubscribed: true,
        message: 'Vous êtes déjà désinscrit de la newsletter L\'Encre.',
      });
    }

    const nowIso = new Date().toISOString();
    const { error: updateError } = await supabase
      .from('newsletter_subscribers')
      .update({
        status: 'unsubscribed',
        unsubscribed_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', subscriber.id);

    if (updateError) throw updateError;

    return res.json({
      unsubscribed: true,
      message: "Votre désinscription de la newsletter L'Encre a bien été prise en compte.",
    });
  } catch (error: any) {
    console.error('[Newsletter] unsubscribe error:', error.message);
    return res.status(500).json({
      error: 'Impossible de traiter votre demande de désinscription.',
    });
  }
};
