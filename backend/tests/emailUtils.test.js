// The emails as the real nodemailer builds them (nodemailer 10: Node 20+,
// TypeScript rewrite). Only the transport is swapped: emailUtils' Gmail SMTP
// settings are captured and the message goes to nodemailer's own JSON
// transport, so every message is composed by nodemailer but nothing is sent
// and no credentials are needed.
const nodemailer = jest.requireActual('nodemailer');

function loadEmailUtils() {
  const sent = [];
  let transportOptions;
  let emailUtils;
  jest.isolateModules(() => {
    jest.doMock('nodemailer', () => ({
      ...nodemailer,
      createTransport: (options) => {
        transportOptions = options;
        const json = nodemailer.createTransport({ jsonTransport: true });
        return {
          sendMail: async (mail) => {
            const info = await json.sendMail(mail);
            // The SMTP envelope (who the server is told to deliver to) is
            // on the send result, not in the message itself.
            sent.push({ ...JSON.parse(info.message), envelope: info.envelope });
            return info;
          },
        };
      },
    }));
    emailUtils = jest.requireActual('../utils/emailUtils');
  });
  return { emailUtils, sent, transportOptions: () => transportOptions };
}

describe('emailUtils with the real nodemailer', () => {
  const originalUser = process.env.EMAIL_USER;
  const originalPass = process.env.EMAIL_PASS;

  beforeEach(() => {
    process.env.EMAIL_USER = 'admin@pyquiz.test';
    process.env.EMAIL_PASS = 'not-a-real-password';
  });

  afterAll(() => {
    process.env.EMAIL_USER = originalUser;
    process.env.EMAIL_PASS = originalPass;
  });

  it('uses Gmail SMTP over TLS with the EMAIL_USER/EMAIL_PASS credentials', () => {
    const { transportOptions } = loadEmailUtils();
    const options = transportOptions();
    expect(options).toEqual({ service: 'gmail', auth: { user: 'admin@pyquiz.test', pass: 'not-a-real-password' } });

    // nodemailer still resolves the well-known service (creating a transport
    // does not connect).
    const resolved = nodemailer.createTransport(options).transporter.options;
    expect(resolved).toMatchObject({ host: 'smtp.gmail.com', port: 465, secure: true });
  });

  it('builds the password-reset email: from "PyQuiz", calm wording, the full link as text, the 1-hour expiry', async () => {
    const { emailUtils, sent } = loadEmailUtils();
    const resetUrl = 'https://pyquiz.picsartacademy.am/reset_password.html?resetKey=abc123';

    await emailUtils.sendPasswordResetEmail('learner@example.com', resetUrl);

    expect(sent).toHaveLength(1);
    const [mail] = sent;
    expect(mail.to).toEqual([{ address: 'learner@example.com', name: '' }]);
    expect(mail.from).toEqual({ address: 'admin@pyquiz.test', name: 'PyQuiz' });
    expect(mail.replyTo).toEqual([{ address: 'admin@pyquiz.test', name: '' }]);
    expect(mail.subject).toBe('PyQuiz: reset your password');

    for (const body of [mail.text, mail.html]) {
      expect(body).toContain('requested for your PyQuiz account on pyquiz.picsartacademy.am');
      expect(body).toContain('The link expires in 1 hour.');
      expect(body).toContain("If you didn't request this, you can ignore this email.");
      // No shouting or alarm wording (spam filters weigh both).
      expect(body).not.toMatch(/\b[A-Z]{3,}\b/);
      expect(body).not.toMatch(/!|urgent|immediately|security alert|suspicious/i);
    }
    // The full link, as a line of its own in the text part and as the link's
    // visible text in the HTML part.
    expect(mail.text.split('\n')).toContain(resetUrl);
    expect(mail.html).toContain(`<a href="${resetUrl}">${resetUrl}</a>`);
    expect(mail.subject).not.toMatch(/\b[A-Z]{3,}\b|!/);
  });

  it('password-reset email: the expiry it states matches the reset key\'s TTL', () => {
    const ResetPassword = require('../models/resetPassword');
    const ttl = ResetPassword.schema.path('createdAt').options.expires;
    expect(ttl).toBe('1h');
  });

  it('password-reset email: names the site from the link and escapes the link in the HTML part', async () => {
    const { emailUtils, sent } = loadEmailUtils();
    const resetUrl = 'http://localhost:3000/reset_password.html?resetKey=abc&x="<b>"';

    await emailUtils.sendPasswordResetEmail('learner@example.com', resetUrl);

    const [mail] = sent;
    expect(mail.text).toContain('your PyQuiz account on localhost:3000.');
    expect(mail.text).toContain(resetUrl);
    expect(mail.html).toContain('resetKey=abc&amp;x=&quot;&lt;b&gt;&quot;');
    expect(mail.html).not.toContain('<b>');
  });

  it('builds the contact notification: only to the admin, with the submission HTML-escaped', async () => {
    const { emailUtils, sent } = loadEmailUtils();

    await emailUtils.sendContactEmail('<b>Jane</b>', 'jane@example.com', 'Hi <script>alert(1)</script> & bye');

    expect(sent).toHaveLength(1);
    const [mail] = sent;
    expect(mail.from).toEqual({ address: 'admin@pyquiz.test', name: 'PyQuiz' });
    expect(mail.to).toEqual([{ address: 'admin@pyquiz.test', name: '' }]);
    expect(mail.envelope.to).toEqual(['admin@pyquiz.test']);
    expect(mail.subject).toBe('New Contact Form Submission from &lt;b&gt;Jane&lt;/b&gt;');
    expect(mail.html).toContain('jane@example.com');
    expect(mail.html).toContain('Hi &lt;script&gt;alert(1)&lt;/script&gt; &amp; bye');
    expect(mail.html).not.toContain('<script>');
  });
});
