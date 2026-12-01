import nodemailer, { type Transporter } from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

export interface SendEmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  from?: string;
}

export interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

let transporterInstance: Transporter | null = null;

/**
 * Creates or retrieves the singleton Nodemailer transporter.
 */
export function getEmailTransporter(): Transporter {
  if (transporterInstance) {
    return transporterInstance;
  }

  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT) || 587;
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const user = process.env.SMTP_USER || '';
  const pass = (process.env.SMTP_PASS || '').replace(/\s+/g, ''); // strip spaces in Google App Passwords

  transporterInstance = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });

  return transporterInstance;
}

/**
 * Verifies that the configured SMTP server and credentials are valid and reachable.
 */
export async function verifySmtpConnection(): Promise<{ success: boolean; message: string }> {
  try {
    const transporter = getEmailTransporter();
    await transporter.verify();
    return {
      success: true,
      message: 'SMTP connection established and authenticated successfully.',
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[SMTP VERIFICATION ERROR]:', message);
    return {
      success: false,
      message: `SMTP connection verification failed: ${message}`,
    };
  }
}

/**
 * Sends a transactional email using the configured SMTP transport.
 */
export async function sendEmail(options: SendEmailOptions): Promise<EmailResult> {
  const fromName = process.env.SMTP_FROM_NAME || 'Akhand Bharat Parishad Akhada Peeth';
  const fromEmail = process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER || 'no-reply@akhadapeeth.org';
  const formattedFrom = `"${fromName}" <${fromEmail}>`;

  const mailOptions = {
    from: options.from || formattedFrom,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text || options.html.replace(/<[^>]*>?/gm, ''),
    replyTo: options.replyTo,
  };

  try {
    const transporter = getEmailTransporter();
    const info = await transporter.sendMail(mailOptions);
    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error(`[EMAIL SEND ERROR] Failed sending to ${options.to}:`, errorMsg);
    return {
      success: false,
      error: errorMsg,
    };
  }
}

/**
 * Branded HTML email layout template.
 */
export function renderEmailTemplate(params: {
  title: string;
  preheader?: string;
  bodyContentHtml: string;
}): string {
  const { title, preheader, bodyContentHtml } = params;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { margin: 0; padding: 0; background-color: #f7f6f4; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1f2937; line-height: 1.6; }
    .wrapper { width: 100%; max-width: 600px; margin: 30px auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e5e7eb; box-shadow: 0 4px 20px rgba(0,0,0,0.06); }
    .header { background: linear-gradient(135deg, #221910 0%, #3a2818 100%); padding: 32px 24px; text-align: center; border-bottom: 4px solid #ee8c2b; }
    .header-logo { font-size: 20px; font-weight: 800; color: #ffffff; letter-spacing: -0.5px; margin: 0; }
    .header-sub { color: #ee8c2b; font-size: 11px; text-transform: uppercase; font-weight: 700; letter-spacing: 1.5px; margin-top: 4px; }
    .content { padding: 36px 32px; }
    .footer { background-color: #faf9f7; padding: 24px; text-align: center; border-top: 1px solid #f0eeea; font-size: 12px; color: #6b7280; }
    .badge { display: inline-block; background-color: rgba(238, 140, 43, 0.15); color: #c96e15; font-size: 11px; font-weight: 700; padding: 4px 12px; border-radius: 9999px; text-transform: uppercase; letter-spacing: 0.5px; }
    .info-card { background-color: #faf9f7; border: 1px solid #edebe8; border-radius: 12px; padding: 18px 20px; margin: 20px 0; }
  </style>
</head>
<body>
  <div style="display: none; max-height: 0; overflow: hidden; mso-hide: all;">
    ${preheader || title}
  </div>

  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f7f6f4; padding: 20px 10px;">
    <tr>
      <td align="center">
        <div class="wrapper">
          <div class="header">
            <h1 class="header-logo">Akhand Bharat Parishad</h1>
            <div class="header-sub">Akhada Peeth • Vrindavan Mathura</div>
          </div>
          <div class="content">
            ${bodyContentHtml}
          </div>
          <div class="footer">
            <p style="margin: 0 0 6px 0; font-weight: 700; color: #374151;">
              Akhand Bharat Parishad Akhada Peeth
            </p>
            <p style="margin: 0 0 6px 0;">
              Akhada Peeth Ashram, Mathura Vrindavan, Uttar Pradesh
            </p>
            <p style="margin: 0; font-size: 11px; color: #9ca3af;">
              Dedicated to Gau Seva, Vedic culture, and spiritual harmony.
            </p>
          </div>
        </div>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

/**
 * Handle public "Send us a Message" form submissions:
 * 1. Sends detailed alert to the Ashram Admin inbox.
 * 2. Sends polite automated confirmation to the sender.
 */
export async function sendContactInquiryEmails(params: {
  name: string;
  email: string;
  subject?: string;
  message: string;
}): Promise<{ success: boolean; message: string }> {
  const { name, email, subject, message } = params;
  const adminEmail = process.env.SMTP_TO_ADMIN || process.env.SMTP_USER || 'sahukirti257@gmail.com';
  const cleanSubject = subject ? subject.trim() : 'General Inquiry';

  // 1. Email to Admin
  const adminHtml = renderEmailTemplate({
    title: `New Inquiry: ${cleanSubject}`,
    preheader: `Message from ${name} (${email})`,
    bodyContentHtml: `
      <div style="margin-bottom: 20px;">
        <span class="badge">Website Contact Inquiry</span>
      </div>
      <h2 style="font-size: 20px; font-weight: 800; color: #111827; margin: 0 0 16px 0;">
        New Message Received
      </h2>
      <p style="color: #4b5563; font-size: 14px; margin-bottom: 20px;">
        A new visitor inquiry has been submitted through the Akhand Bharat Parishad website contact form.
      </p>

      <div class="info-card">
        <table width="100%" cellpadding="6" cellspacing="0" style="font-size: 13px;">
          <tr>
            <td width="30%" style="font-weight: 700; color: #6b7280;">Visitor Name:</td>
            <td style="color: #111827; font-weight: 600;">${name}</td>
          </tr>
          <tr>
            <td style="font-weight: 700; color: #6b7280;">Email Address:</td>
            <td style="color: #111827;"><a href="mailto:${email}" style="color: #ee8c2b; text-decoration: none;">${email}</a></td>
          </tr>
          <tr>
            <td style="font-weight: 700; color: #6b7280;">Subject:</td>
            <td style="color: #111827; font-weight: 600;">${cleanSubject}</td>
          </tr>
        </table>
      </div>

      <div style="background-color: #faf9f7; border-left: 4px solid #ee8c2b; border-radius: 8px; padding: 16px; margin: 20px 0;">
        <p style="margin: 0 0 6px 0; font-size: 12px; font-weight: 700; text-transform: uppercase; color: #854d0e;">
          Message Content:
        </p>
        <p style="margin: 0; font-size: 14px; color: #1f2937; white-space: pre-wrap; line-height: 1.6;">${message}</p>
      </div>

      <p style="font-size: 12px; color: #6b7280; margin-top: 24px;">
        You can reply directly to this email to contact <strong>${name}</strong> at <strong>${email}</strong>.
      </p>
    `,
  });

  const adminSendResult = await sendEmail({
    to: adminEmail,
    replyTo: email,
    subject: `📩 [Website Inquiry] ${cleanSubject} — from ${name}`,
    html: adminHtml,
  });

  // 2. Auto-reply to Visitor
  const visitorHtml = renderEmailTemplate({
    title: 'Thank You for Contacting Us',
    preheader: 'We have received your message and will respond shortly.',
    bodyContentHtml: `
      <div style="text-align: center; margin-bottom: 20px;">
        <span class="badge">Inquiry Acknowledgment</span>
      </div>
      <h2 style="font-size: 20px; font-weight: 800; color: #111827; margin: 0 0 16px 0; text-align: center;">
        Namaste, ${name}!
      </h2>
      <p style="color: #4b5563; font-size: 14px; text-align: center; margin-bottom: 24px;">
        Thank you for reaching out to <strong>Akhand Bharat Parishad Akhada Peeth</strong>. We have safely received your inquiry and our Ashram seva team will get back to you shortly.
      </p>

      <div class="info-card">
        <p style="margin: 0 0 8px 0; font-size: 12px; font-weight: 700; color: #6b7280; text-transform: uppercase;">
          Your Inquiry Summary:
        </p>
        <p style="margin: 0 0 6px 0; font-size: 13px; color: #111827;"><strong>Subject:</strong> ${cleanSubject}</p>
        <p style="margin: 0; font-size: 13px; color: #4b5563; font-style: italic;">"${message.substring(0, 150)}${message.length > 150 ? '...' : ''}"</p>
      </div>

      <p style="color: #4b5563; font-size: 13px; line-height: 1.6;">
        For urgent matters regarding Gaushala visits, special pooja bookings, or donations, you can also reach us via phone at <strong>+91 9536713444</strong> or WhatsApp at <strong>+91 8755561112</strong>.
      </p>
    `,
  });

  // Visitor acknowledgment (non-blocking)
  sendEmail({
    to: email,
    subject: `Namaste ${name} — We Received Your Inquiry | Akhand Bharat Parishad`,
    html: visitorHtml,
  }).catch((err) => console.warn('[AUTO-REPLY WARNING]:', err));

  if (!adminSendResult.success) {
    return {
      success: false,
      message: adminSendResult.error || 'Failed to dispatch email.',
    };
  }

  return {
    success: true,
    message: 'Message sent successfully. Our team will contact you shortly.',
  };
}

/**
 * Send Volunteer Application Status Notification
 */
export async function sendVolunteerStatusEmail(params: {
  volunteerName: string;
  volunteerEmail: string;
  applicationId: string;
  status: string;
  remarks?: string;
  arrivalDate?: string;
}): Promise<EmailResult> {
  const { volunteerName, volunteerEmail, applicationId, status, remarks, arrivalDate } = params;

  const isApproved = status.toLowerCase() === 'approved';
  const statusColor = isApproved ? '#059669' : '#d97706';

  const body = `
    <div style="text-align: center; margin-bottom: 20px;">
      <span class="badge" style="background-color: ${isApproved ? 'rgba(5, 150, 105, 0.15)' : 'rgba(217, 119, 6, 0.15)'}; color: ${statusColor};">
        Application ${status.toUpperCase()}
      </span>
    </div>
    <h2 style="font-size: 20px; font-weight: 800; color: #111827; margin: 0 0 16px 0; text-align: center;">
      Namaste ${volunteerName},
    </h2>
    <p style="color: #4b5563; font-size: 14px; text-align: center; margin-bottom: 24px;">
      ${
        isApproved
          ? 'We are delighted to inform you that your volunteer seva application has been <strong>Approved</strong>!'
          : `There is an update on your volunteer application status: <strong>${status}</strong>.`
      }
    </p>

    <div class="info-card">
      <table width="100%" cellpadding="6" cellspacing="0" style="font-size: 13px;">
        <tr>
          <td width="40%" style="font-weight: 700; color: #6b7280;">Application ID:</td>
          <td style="color: #111827; font-weight: 700;">${applicationId}</td>
        </tr>
        <tr>
          <td style="font-weight: 700; color: #6b7280;">Current Status:</td>
          <td style="color: ${statusColor}; font-weight: 700; text-transform: uppercase;">${status}</td>
        </tr>
        ${
          arrivalDate
            ? `<tr>
                <td style="font-weight: 700; color: #6b7280;">Expected Arrival:</td>
                <td style="color: #111827; font-weight: 600;">${arrivalDate}</td>
              </tr>`
            : ''
        }
      </table>
    </div>

    ${
      remarks
        ? `
      <div style="background-color: #faf9f7; border-left: 4px solid #ee8c2b; border-radius: 8px; padding: 14px; margin: 20px 0;">
        <p style="margin: 0 0 4px 0; font-size: 12px; font-weight: 700; color: #854d0e;">Ashram Remarks:</p>
        <p style="margin: 0; font-size: 13px; color: #374151;">${remarks}</p>
      </div>
      `
        : ''
    }

    <p style="font-size: 13px; color: #4b5563; line-height: 1.6;">
      Please ensure you carry a valid Government photo ID when arriving at the Ashram. For any changes to your itinerary, reach out to our coordinator.
    </p>
  `;

  return sendEmail({
    to: volunteerEmail,
    subject: `Seva Application Update: ${status.toUpperCase()} (${applicationId}) - Akhand Bharat Parishad`,
    html: renderEmailTemplate({
      title: `Volunteer Seva Update - ${status}`,
      preheader: `Your Seva Application ${applicationId} is ${status}`,
      bodyContentHtml: body,
    }),
  });
}
