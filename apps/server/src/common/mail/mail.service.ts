import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/**
 * Sends email over SMTP. Configure with SMTP_HOST, SMTP_PORT, SMTP_USER,
 * SMTP_PASS and MAIL_FROM (SMTP_SECURE=true for port 465 is inferred).
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null = null;

  constructor(private readonly config: ConfigService) {}

  get isConfigured(): boolean {
    return !!(
      this.config.get('SMTP_HOST') &&
      this.config.get('SMTP_USER') &&
      this.config.get('SMTP_PASS')
    );
  }

  private getTransporter(): Transporter {
    if (this.transporter) return this.transporter;
    if (!this.isConfigured) {
      throw new ServiceUnavailableException(
        'Email is not set up on the server. Ask the administrator to add the SMTP settings.',
      );
    }
    const port = Number(this.config.get('SMTP_PORT')) || 587;
    const secureSetting = this.config.get<string>('SMTP_SECURE');
    this.transporter = nodemailer.createTransport({
      host: this.config.get<string>('SMTP_HOST'),
      port,
      secure: secureSetting ? secureSetting === 'true' : port === 465,
      auth: {
        user: this.config.get<string>('SMTP_USER'),
        pass: this.config.get<string>('SMTP_PASS'),
      },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
    return this.transporter;
  }

  async send(message: MailMessage): Promise<void> {
    const transporter = this.getTransporter();
    const from =
      this.config.get<string>('MAIL_FROM') || this.config.get<string>('SMTP_USER');
    try {
      const info = await transporter.sendMail({ from, ...message });
      this.logger.log(`Email "${message.subject}" sent (${info.messageId})`);
    } catch (err) {
      this.logger.error(`Email "${message.subject}" failed`, err as Error);
      throw new ServiceUnavailableException(
        'The email could not be sent. Check the address and try again.',
      );
    }
  }
}
