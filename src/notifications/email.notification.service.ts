import { Injectable } from '@nestjs/common';
import { createTransport } from 'nodemailer';

// Shared by every instance of the service, so there is one connection pool.
const transporter = createTransport(
  {
    host: process.env.EMAIL_HOST,
    name: 'unops.org',
    pool: true,
    port: 587,
    secure: false,
    tls: {
      rejectUnauthorized: false,
    },
  },
  {
    from: process.env.EMAIL,
  },
);

@Injectable()
export class EmailNotificationService {
  from: string = process.env.EMAIL;

  async sendMail(
    to: string,
    subject: string,
    text: string,
    emailTemplate: string = '',
  ) {
    transporter
      .sendMail({
        to: to, //user.email, // list of receivers
        from: this.from, // sender address
        subject: subject, // Subject line
        text: text, // plaintext body
        html: emailTemplate, // HTML body content
      })
      .catch((e) => {
        console.error(`Failed to send email to ${to} ("${subject}"): ${e?.message ?? e}`);
      });
  }

}
