import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env.js';

export interface EmailSendResult {
  sent: boolean;
  provider: 'brevo' | 'smtp' | 'dev-in-memory' | 'none';
  error?: string;
  previewUrl?: string;
}

export interface SentEmailRecord {
  to: string;
  subject: string;
  html: string;
  text: string;
  timestamp: Date;
  meta?: Record<string, unknown>;
}

/**
 * Interface for pluggable Email Delivery Adapters
 */
export interface IEmailAdapter {
  sendVerificationEmail(to: string, name: string, token: string): Promise<EmailSendResult>;
  sendPasswordResetEmail(to: string, name: string, token: string): Promise<EmailSendResult>;
}

/**
 * Production SMTP Adapter using Nodemailer
 */
export class SmtpEmailAdapter implements IEmailAdapter {
  private transporter: Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT || 587,
      secure: env.SMTP_PORT === 465,
      auth:
        env.SMTP_USER && env.SMTP_PASSWORD
          ? {
              user: env.SMTP_USER,
              pass: env.SMTP_PASSWORD
            }
          : undefined
    });
  }

  async sendVerificationEmail(to: string, name: string, token: string): Promise<EmailSendResult> {
    const verifyUrl = `${env.WEB_ORIGIN}/verify-email?token=${token}`;
    const subject = 'Verify your email address - TheOldverse OTT';
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #030712; color: #F3F4F6; padding: 40px 20px; border-radius: 8px;">
        <h2 style="color: #60A5FA; margin-bottom: 16px;">TheOldverse OTT</h2>
        <p>Hello ${escapeHtml(name)},</p>
        <p>Thank you for creating an account with TheOldverse OTT. Please verify your email address to complete your registration:</p>
        <div style="margin: 32px 0;">
          <a href="${verifyUrl}" style="background: linear-gradient(135deg, #2563EB, #1D4ED8); color: #FFFFFF; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 600; display: inline-block;">Verify Email Address</a>
        </div>
        <p style="color: #9CA3AF; font-size: 0.875rem;">This link expires in 24 hours. If you did not sign up for an account, please ignore this email.</p>
      </div>
    `;
    const text = `Hello ${name},\n\nPlease verify your email for TheOldverse OTT by opening the following link:\n${verifyUrl}\n\nThis link expires in 24 hours.`;

    try {
      await this.transporter.sendMail({
        from: env.SMTP_FROM,
        to,
        subject,
        html,
        text
      });
      return { sent: true, provider: 'smtp' };
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown SMTP Error';
      return { sent: false, provider: 'smtp', error: errorMsg };
    }
  }

  async sendPasswordResetEmail(to: string, name: string, token: string): Promise<EmailSendResult> {
    const resetUrl = `${env.WEB_ORIGIN}/reset-password?token=${token}`;
    const subject = 'Reset your password - TheOldverse OTT';
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #030712; color: #F3F4F6; padding: 40px 20px; border-radius: 8px;">
        <h2 style="color: #60A5FA; margin-bottom: 16px;">TheOldverse OTT</h2>
        <p>Hello ${escapeHtml(name)},</p>
        <p>We received a request to reset your password for your TheOldverse OTT account. Click the button below to choose a new password:</p>
        <div style="margin: 32px 0;">
          <a href="${resetUrl}" style="background: linear-gradient(135deg, #2563EB, #1D4ED8); color: #FFFFFF; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 600; display: inline-block;">Reset Password</a>
        </div>
        <p style="color: #9CA3AF; font-size: 0.875rem;">This password reset link expires in 15 minutes. If you did not request a password reset, your account remains secure and no action is required.</p>
      </div>
    `;
    const text = `Hello ${name},\n\nReset your password for TheOldverse OTT by opening the following link:\n${resetUrl}\n\nThis link expires in 15 minutes.`;

    try {
      await this.transporter.sendMail({
        from: env.SMTP_FROM,
        to,
        subject,
        html,
        text
      });
      return { sent: true, provider: 'smtp' };
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown SMTP Error';
      return { sent: false, provider: 'smtp', error: errorMsg };
    }
  }
}

/**
 * Development-Only In-Memory Email Adapter
 * Used when SMTP credentials are not configured in development or testing.
 * Stores emails in a local memory mailbox so tests can inspect them.
 * NEVER enabled in production.
 */
export class DevEmailAdapter implements IEmailAdapter {
  private static sentMails: SentEmailRecord[] = [];

  static getSentMails(): SentEmailRecord[] {
    return [...this.sentMails];
  }

  static getLatestMail(): SentEmailRecord | undefined {
    return this.sentMails[this.sentMails.length - 1];
  }

  static clear(): void {
    this.sentMails = [];
  }

  async sendVerificationEmail(to: string, name: string, token: string): Promise<EmailSendResult> {
    if (env.NODE_ENV === 'production') {
      return {
        sent: false,
        provider: 'none',
        error: 'Dev email adapter is strictly prohibited in production mode'
      };
    }

    const verifyUrl = `${env.WEB_ORIGIN}/verify-email?token=${token}`;
    const subject = 'Verify your email address - TheOldverse OTT';
    const text = `[DEV ONLY] Hello ${name}, please verify your email: ${verifyUrl}`;

    DevEmailAdapter.sentMails.push({
      to,
      subject,
      html: `<p>${text}</p>`,
      text,
      timestamp: new Date(),
      meta: { token, verifyUrl, type: 'verification' }
    });

    if (env.NODE_ENV === 'development') {
      console.log(`\n======================================================`);
      console.log(`[DEV-ONLY EMAIL ADAPTER - VERIFY EMAIL]`);
      console.log(`To: ${to}`);
      console.log(`Verification URL: ${verifyUrl}`);
      console.log(`======================================================\n`);
    }

    return { sent: true, provider: 'dev-in-memory', previewUrl: verifyUrl };
  }

  async sendPasswordResetEmail(to: string, name: string, token: string): Promise<EmailSendResult> {
    if (env.NODE_ENV === 'production') {
      return {
        sent: false,
        provider: 'none',
        error: 'Dev email adapter is strictly prohibited in production mode'
      };
    }

    const resetUrl = `${env.WEB_ORIGIN}/reset-password?token=${token}`;
    const subject = 'Reset your password - TheOldverse OTT';
    const text = `[DEV ONLY] Hello ${name}, reset your password: ${resetUrl}`;

    DevEmailAdapter.sentMails.push({
      to,
      subject,
      html: `<p>${text}</p>`,
      text,
      timestamp: new Date(),
      meta: { token, resetUrl, type: 'password-reset' }
    });

    if (env.NODE_ENV === 'development') {
      console.log(`\n======================================================`);
      console.log(`[DEV-ONLY EMAIL ADAPTER - RESET PASSWORD]`);
      console.log(`To: ${to}`);
      console.log(`Reset URL: ${resetUrl}`);
      console.log(`======================================================\n`);
    }

    return { sent: true, provider: 'dev-in-memory', previewUrl: resetUrl };
  }
}

/**
 * Email Service Factory
 */
export class EmailService {
  private static adapter: IEmailAdapter | null = null;
  private static smtpTransporter: Transporter | null = null;

  static isBrevoConfigured(): boolean {
    return Boolean(env.BREVO_API_KEY && env.BREVO_API_KEY.trim().length > 0);
  }

  static isSmtpConfigured(): boolean {
    return this.isBrevoConfigured() || Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD);
  }

  private static resolveSender(): { name: string; email: string } {
    const fallbackFrom = env.SMTP_FROM || '';
    const angleMatch = fallbackFrom.match(/<([^>]+)>/);
    const parsedEmail = angleMatch ? angleMatch[1].trim() : fallbackFrom.includes('@') ? fallbackFrom.trim() : '';
    const email = (env.BREVO_SENDER_EMAIL || parsedEmail || env.SMTP_USER || 'no-reply@theoldverse.tv').trim();
    const name = (env.BREVO_SENDER_NAME || 'TheOldverse OTT').trim();
    return { name, email };
  }

  private static async sendViaBrevo(params: {
    to: string;
    toName?: string;
    subject: string;
    html: string;
    text: string;
  }): Promise<EmailSendResult> {
    const apiKey = env.BREVO_API_KEY?.trim();
    if (!apiKey) {
      return { sent: false, provider: 'none', error: 'BREVO_API_KEY is not configured' };
    }

    const sender = this.resolveSender();

    try {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'content-type': 'application/json',
          accept: 'application/json'
        },
        body: JSON.stringify({
          sender,
          to: [{ email: params.to, name: params.toName || params.to.split('@')[0] }],
          subject: params.subject,
          htmlContent: params.html,
          textContent: params.text
        })
      });

      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        let detail = errBody;
        try {
          const parsed = JSON.parse(errBody);
          detail = parsed.message || errBody;
        } catch {
          // keep raw text
        }
        console.error(`[EmailService] Brevo API error (${response.status}):`, detail);
        return {
          sent: false,
          provider: 'brevo',
          error: detail || `Brevo API returned HTTP ${response.status}`
        };
      }

      return { sent: true, provider: 'brevo' };
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown Brevo network error';
      console.error('[EmailService] Brevo request failed:', errorMsg);
      return { sent: false, provider: 'brevo', error: errorMsg };
    }
  }

  private static getSmtpTransporter(): Transporter | null {
    if (!(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD)) return null;
    if (this.smtpTransporter) return this.smtpTransporter;

    const port = env.SMTP_PORT || 587;
    this.smtpTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: env.SMTP_USER!,
        pass: env.SMTP_PASSWORD!
      }
    });
    return this.smtpTransporter;
  }

  /**
   * Send a real branded Supabase OTP + confirmation link email via Brevo API or configured SMTP.
   */
  static async sendSupabaseOtpEmail(params: {
    to: string;
    fullName: string;
    otp: string;
    actionLink?: string;
  }): Promise<EmailSendResult> {
    const subject = `${params.otp} is your TheOldverse OTT verification code`;
    const safeName = escapeHtml(params.fullName || 'Member');
    const safeOtp = escapeHtml(params.otp);
    const linkBlock = params.actionLink
      ? `<div style="margin: 24px 0;"><a href="${params.actionLink}" style="background:#000000;color:#FFFFFF;text-decoration:none;padding:12px 24px;border-radius:6px;font-weight:600;display:inline-block;">Confirm Email Address</a></div>`
      : '';

    const html = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#FFFFFF;color:#09090B;border:1px solid #E4E4E7;border-radius:12px;">
        <h2 style="margin:0 0 12px;font-size:20px;color:#09090B;">TheOldverse OTT</h2>
        <p style="margin:0 0 16px;color:#3F3F46;font-size:15px;">Hi ${safeName},</p>
        <p style="margin:0 0 20px;color:#3F3F46;font-size:15px;line-height:1.5;">Your account has been created. Enter this real-time verification OTP code to activate your account:</p>
        <div style="background:#F4F4F5;border:1px solid #D4D4D8;border-radius:10px;padding:18px;text-align:center;margin:0 0 20px;">
          <span style="font-size:30px;font-weight:800;letter-spacing:8px;color:#09090B;font-family:monospace;">${safeOtp}</span>
        </div>
        ${linkBlock}
        <p style="margin:20px 0 0;color:#71717A;font-size:13px;">If you did not request this code, you can safely ignore this email.</p>
      </div>
    `;

    const text = `Hi ${params.fullName || 'Member'},\n\nYour TheOldverse OTT verification OTP code is: ${params.otp}\n${
      params.actionLink ? `\nOr confirm using this link: ${params.actionLink}\n` : ''
    }\nIf you did not request this, you can safely ignore this email.`;

    if (this.isBrevoConfigured()) {
      return this.sendViaBrevo({
        to: params.to,
        toName: params.fullName,
        subject,
        html,
        text
      });
    }

    const transporter = this.getSmtpTransporter();
    if (!transporter) {
      return {
        sent: false,
        provider: 'none',
        error: 'Neither BREVO_API_KEY nor Custom SMTP is configured'
      };
    }

    try {
      await transporter.sendMail({
        from: env.SMTP_FROM || env.SMTP_USER,
        to: params.to,
        subject,
        html,
        text
      });
      return { sent: true, provider: 'smtp' };
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown SMTP Error';
      console.error('[EmailService] SMTP OTP send failed:', errorMsg);
      return { sent: false, provider: 'smtp', error: errorMsg };
    }
  }

  /**
   * Send a real branded Supabase password recovery email via Brevo API or configured SMTP.
   */
  static async sendSupabaseRecoveryEmail(params: {
    to: string;
    fullName?: string;
    actionLink: string;
  }): Promise<EmailSendResult> {
    const subject = 'Reset your password - TheOldverse OTT';
    const safeName = escapeHtml(params.fullName || 'Member');
    const html = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#FFFFFF;color:#09090B;border:1px solid #E4E4E7;border-radius:12px;">
        <h2 style="margin:0 0 12px;font-size:20px;color:#09090B;">TheOldverse OTT</h2>
        <p style="margin:0 0 16px;color:#3F3F46;font-size:15px;">Hi ${safeName},</p>
        <p style="margin:0 0 20px;color:#3F3F46;font-size:15px;line-height:1.5;">We received a request to reset your password. Click the button below to choose a new password:</p>
        <div style="margin:24px 0;">
          <a href="${params.actionLink}" style="background:#000000;color:#FFFFFF;text-decoration:none;padding:12px 24px;border-radius:6px;font-weight:600;display:inline-block;">Reset Password</a>
        </div>
        <p style="margin:20px 0 0;color:#71717A;font-size:13px;">If you did not request a password reset, you can safely ignore this email.</p>
      </div>
    `;
    const text = `Hi ${params.fullName || 'Member'},\n\nReset your TheOldverse OTT password using this link:\n${params.actionLink}\n\nIf you did not request this, you can safely ignore this email.`;

    if (this.isBrevoConfigured()) {
      return this.sendViaBrevo({
        to: params.to,
        toName: params.fullName,
        subject,
        html,
        text
      });
    }

    const transporter = this.getSmtpTransporter();
    if (!transporter) {
      return {
        sent: false,
        provider: 'none',
        error: 'Neither BREVO_API_KEY nor Custom SMTP is configured'
      };
    }

    try {
      await transporter.sendMail({
        from: env.SMTP_FROM || env.SMTP_USER,
        to: params.to,
        subject,
        html,
        text
      });
      return { sent: true, provider: 'smtp' };
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown SMTP Error';
      console.error('[EmailService] SMTP recovery send failed:', errorMsg);
      return { sent: false, provider: 'smtp', error: errorMsg };
    }
  }

  static getAdapter(): IEmailAdapter {
    if (this.adapter) {
      return this.adapter;
    }

    // Check if SMTP is configured
    if (env.SMTP_HOST && env.SMTP_PORT) {
      this.adapter = new SmtpEmailAdapter();
    } else if (env.ENABLE_DEV_EMAIL_ADAPTER && env.NODE_ENV !== 'production') {
      this.adapter = new DevEmailAdapter();
    } else {
      // Dummy no-op adapter that reports unconfigured infrastructure
      this.adapter = {
        async sendVerificationEmail() {
          return { sent: false, provider: 'none', error: 'No email service configured' };
        },
        async sendPasswordResetEmail() {
          return { sent: false, provider: 'none', error: 'No email service configured' };
        }
      };
    }

    return this.adapter;
  }

  static setAdapter(adapter: IEmailAdapter): void {
    this.adapter = adapter;
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
