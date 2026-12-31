import axios from 'axios';
import net from 'net';
import tls from 'tls';

export interface MailPayload {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface MailResult {
  sent: boolean;
  configured: boolean;
  provider?: 'resend' | 'smtp';
  error?: string;
}

function extractAddress(fromHeader: string): string {
  const match = fromHeader.match(/<([^>]+)>/);
  return (match ? match[1] : fromHeader).trim();
}

function encodeHeaderUtf8(value: string): string {
  return `=?UTF-8?B?${Buffer.from(value, 'utf-8').toString('base64')}?=`;
}

function readSmtpResponse(socket: net.Socket | tls.TLSSocket): Promise<{ code: number; message: string }> {
  return new Promise((resolve, reject) => {
    let buffer = '';

    const cleanup = () => {
      socket.removeListener('data', onData);
      socket.removeListener('error', onError);
      socket.removeListener('timeout', onTimeout);
    };

    const onError = (err: Error) => {
      cleanup();
      reject(err);
    };

    const onTimeout = () => {
      cleanup();
      reject(new Error('Délai dépassé lors de la communication SMTP'));
    };

    const onData = (chunk: Buffer) => {
      buffer += chunk.toString('utf-8');
      const lines = buffer.split(/\r?\n/);
      // Keep incomplete trailing line in buffer
      const completeLines = lines.slice(0, -1);
      for (const line of completeLines) {
        if (/^\d{3}\s/.test(line)) {
          cleanup();
          resolve({ code: parseInt(line.slice(0, 3), 10), message: buffer.trim() });
          return;
        }
      }
    };

    socket.on('data', onData);
    socket.on('error', onError);
    socket.on('timeout', onTimeout);
  });
}

async function sendSmtpCommand(
  socket: net.Socket | tls.TLSSocket,
  command: string,
  expectedCodes: number[]
): Promise<{ code: number; message: string }> {
  socket.write(`${command}\r\n`);
  const resp = await readSmtpResponse(socket);
  if (!expectedCodes.includes(resp.code)) {
    throw new Error(`SMTP error (${resp.code}): ${resp.message}`);
  }
  return resp;
}

async function sendViaSmtp(payload: MailPayload): Promise<MailResult> {
  const host = process.env.SMTP_HOST?.trim();
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  const fromHeader = process.env.MAIL_FROM || "L'Encre <no-reply@lencre.ci>";
  const fromAddress = extractAddress(fromHeader);

  if (!host || !user || !pass) {
    return { sent: false, configured: false };
  }

  const useImplicitTls = port === 465 || process.env.SMTP_SECURE === 'true';
  let socket: net.Socket | tls.TLSSocket;

  if (useImplicitTls) {
    socket = tls.connect({
      host,
      port,
      servername: host,
      rejectUnauthorized: true,
    });
  } else {
    socket = net.connect({ host, port });
  }

  socket.setTimeout(15000);

  try {
    await new Promise<void>((resolve, reject) => {
      const event = useImplicitTls ? 'secureConnect' : 'connect';
      socket.once(event, () => resolve());
      socket.once('error', reject);
    });

    const greeting = await readSmtpResponse(socket);
    if (greeting.code !== 220) {
      throw new Error(`SMTP greeting invalid (${greeting.code}): ${greeting.message}`);
    }

    const ehloHost = fromAddress.split('@')[1] || 'lencre.ci';
    await sendSmtpCommand(socket, `EHLO ${ehloHost}`, [250]);

    if (!useImplicitTls) {
      await sendSmtpCommand(socket, 'STARTTLS', [220]);
      socket = await new Promise<tls.TLSSocket>((resolve, reject) => {
        const tlsSocket = tls.connect(
          {
            socket,
            servername: host,
            rejectUnauthorized: true,
          },
          () => resolve(tlsSocket)
        );
        tlsSocket.once('error', reject);
      });
      socket.setTimeout(15000);
      await sendSmtpCommand(socket, `EHLO ${ehloHost}`, [250]);
    }

    await sendSmtpCommand(socket, 'AUTH LOGIN', [334]);
    await sendSmtpCommand(socket, Buffer.from(user, 'utf-8').toString('base64'), [334]);
    await sendSmtpCommand(socket, Buffer.from(pass, 'utf-8').toString('base64'), [235]);

    await sendSmtpCommand(socket, `MAIL FROM:<${fromAddress}>`, [250]);
    await sendSmtpCommand(socket, `RCPT TO:<${payload.to}>`, [250, 251]);
    await sendSmtpCommand(socket, 'DATA', [354]);

    const boundary = `----=_Part_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const messageLines = [
      `From: ${fromHeader}`,
      `To: <${payload.to}>`,
      `Subject: ${encodeHeaderUtf8(payload.subject)}`,
      `Date: ${new Date().toUTCString()}`,
      `Message-ID: <${Date.now()}.${Math.random().toString(36).slice(2)}@${ehloHost}>`,
      'MIME-Version: 1.0',
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      Buffer.from(payload.text, 'utf-8').toString('base64').replace(/(.{76})/g, '$1\r\n'),
      '',
      `--${boundary}`,
      'Content-Type: text/html; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      Buffer.from(payload.html, 'utf-8').toString('base64').replace(/(.{76})/g, '$1\r\n'),
      '',
      `--${boundary}--`,
      '.',
    ];

    const rawBody = messageLines.join('\r\n');
    socket.write(`${rawBody}\r\n`);
    const dataResp = await readSmtpResponse(socket);
    if (dataResp.code !== 250) {
      throw new Error(`SMTP DATA rejected (${dataResp.code}): ${dataResp.message}`);
    }

    await sendSmtpCommand(socket, 'QUIT', [221]).catch(() => undefined);
    socket.end();

    return { sent: true, configured: true, provider: 'smtp' };
  } catch (err: any) {
    socket.destroy();
    return {
      sent: false,
      configured: true,
      provider: 'smtp',
      error: err?.message || 'Erreur SMTP inconnue',
    };
  }
}

/**
 * Envoie un e-mail transactionnel via Resend (si RESEND_API_KEY est défini)
 * ou via SMTP sécurisé TLS/STARTTLS (si SMTP_HOST/SMTP_USER/SMTP_PASS sont définis).
 */
export async function sendMail(payload: MailPayload): Promise<MailResult> {
  const fromHeader = process.env.MAIL_FROM || "L'Encre <no-reply@lencre.ci>";

  if (process.env.RESEND_API_KEY) {
    try {
      await axios.post(
        'https://api.resend.com/emails',
        {
          from: fromHeader,
          to: [payload.to],
          subject: payload.subject,
          text: payload.text,
          html: payload.html,
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
          },
          timeout: 10000,
        }
      );
      return { sent: true, configured: true, provider: 'resend' };
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Erreur Resend';
      return { sent: false, configured: true, provider: 'resend', error: msg };
    }
  }

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return sendViaSmtp(payload);
  }

  return { sent: false, configured: false };
}
