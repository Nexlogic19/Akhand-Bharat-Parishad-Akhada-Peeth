import { Request, Response } from 'express';
import {
  verifySmtpConnection,
  sendEmail,
  sendContactInquiryEmails,
  renderEmailTemplate,
} from '../services/emailService.js';

/**
 * Handle public contact message submission from Contact Us page.
 */
export async function submitContactMessageHandler(req: Request, res: Response): Promise<void> {
  try {
    const { name, email, subject, message } = req.body;

    if (!name || !email || !message) {
      res.status(400).json({
        success: false,
        message: 'Name, email, and message are required fields.',
      });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
      return;
    }

    const result = await sendContactInquiryEmails({
      name: name.trim(),
      email: email.trim(),
      subject: subject ? subject.trim() : undefined,
      message: message.trim(),
    });

    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'Your message has been sent successfully. We will contact you shortly.',
      });
    } else {
      res.status(500).json({
        success: false,
        message: result.message || 'Failed to send message. Please try again.',
      });
    }
  } catch (error: unknown) {
    console.error('[EMAIL CONTROLLER] Error in submitContactMessageHandler:', error);
    res.status(500).json({
      success: false,
      message: 'An unexpected error occurred while sending your message.',
    });
  }
}

/**
 * Test SMTP connection and dispatch test email.
 */
export async function testSmtpHandler(_req: Request, res: Response): Promise<void> {
  try {
    const verification = await verifySmtpConnection();
    if (!verification.success) {
      res.status(500).json({
        success: false,
        message: verification.message,
      });
      return;
    }

    const targetEmail = process.env.SMTP_TO_ADMIN || process.env.SMTP_USER || 'sahukirti257@gmail.com';
    const testSend = await sendEmail({
      to: targetEmail,
      subject: '✅ SMTP Email Test - Akhand Bharat Parishad',
      html: renderEmailTemplate({
        title: 'SMTP Test Successful',
        preheader: 'Your SMTP service is fully operational',
        bodyContentHtml: `
          <h2 style="font-size: 20px; font-weight: 800; color: #111827; margin: 0 0 16px 0; text-align: center;">
            SMTP Test Completed Successfully!
          </h2>
          <p style="color: #4b5563; font-size: 14px; text-align: center;">
            The Akhand Bharat Parishad email system has verified the connection and can successfully deliver outgoing emails.
          </p>
        `,
      }),
    });

    if (testSend.success) {
      res.status(200).json({
        success: true,
        message: `SMTP connection verified and test email sent to ${targetEmail}`,
        messageId: testSend.messageId,
      });
    } else {
      res.status(500).json({
        success: false,
        message: testSend.error || 'SMTP verified but test email failed to send.',
      });
    }
  } catch (error: unknown) {
    console.error('[EMAIL CONTROLLER] Error in testSmtpHandler:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to execute SMTP verification.',
    });
  }
}

/**
 * Generic protected endpoint for sending custom emails (e.g. notices, custom letters).
 */
export async function sendCustomEmailHandler(req: Request, res: Response): Promise<void> {
  try {
    const { to, subject, message } = req.body;

    if (!to || !subject || !message) {
      res.status(400).json({
        success: false,
        message: 'Recipient (to), subject, and message are required.',
      });
      return;
    }

    const html = renderEmailTemplate({
      title: subject,
      bodyContentHtml: `
        <h2 style="font-size: 20px; font-weight: 800; color: #111827; margin: 0 0 16px 0;">
          ${subject}
        </h2>
        <div style="font-size: 14px; color: #374151; line-height: 1.6; white-space: pre-wrap;">
          ${message}
        </div>
      `,
    });

    const result = await sendEmail({
      to,
      subject,
      html,
    });

    if (result.success) {
      res.status(200).json({
        success: true,
        message: `Email successfully sent to ${Array.isArray(to) ? to.join(', ') : to}`,
        messageId: result.messageId,
      });
    } else {
      res.status(500).json({
        success: false,
        message: result.error || 'Failed to dispatch email.',
      });
    }
  } catch (error: unknown) {
    console.error('[EMAIL CONTROLLER] Error in sendCustomEmailHandler:', error);
    res.status(500).json({
      success: false,
      message: 'An unexpected error occurred while sending the email.',
    });
  }
}
