const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// The display name on every email PyQuiz sends (the address is EMAIL_USER).
const SENDER_NAME = 'PyQuiz';

function sender() {
    return { name: SENDER_NAME, address: process.env.EMAIL_USER };
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (match) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[match]));
}

const sendContactEmail = async (name, email, message) => {
    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeMessage = escapeHtml(message);

    const mailOptions = {
        from: sender(),
        to: process.env.EMAIL_USER, // Send to yourself (admin)
        subject: `New Contact Form Submission from ${safeName}`,
        html: `
            <h2>New Contact Form Submission</h2>
            <p><strong>Name:</strong> ${safeName}</p>
            <p><strong>Email:</strong> ${safeEmail}</p>
            <p><strong>Message:</strong></p>
            <p>${safeMessage}</p>
        `
    };

    // No auto-reply to the submitter (docs/AUDIT.md Phase 4, item 13,
    // dropped entirely per decision): it would send attacker-controlled
    // content to an attacker-controlled address, making this endpoint a
    // free-text email relay. The message is still saved
    // (contactService.submitContact); the mail below is the only email now
    // sent, and it only ever goes to the admin.
    try {
        await transporter.sendMail(mailOptions);
        return true;
    } catch (error) {
        console.error('Error sending email:', error);
        throw error;
    }
};

// Plain, calm wording with the full link shown as text: the reset email
// landed in spam with SPF, DKIM and DMARC all passing, so the content and
// look were the cause. The site's name is the reset link's own host
// (CLIENT_URI), so production says pyquiz.picsartacademy.am.
// The link lasts 1 hour: the reset key's TTL in models/resetPassword.js.
const sendPasswordResetEmail = async (email, resetUrl) => {
    const site = new URL(resetUrl).host;
    const safeUrl = escapeHtml(resetUrl);
    const safeSite = escapeHtml(site);

    const mailOptions = {
        from: sender(),
        to: email,
        subject: 'PyQuiz: reset your password',
        text: [
            'Hello,',
            '',
            `A password reset was requested for your PyQuiz account on ${site}.`,
            'To choose a new password, open this link:',
            '',
            resetUrl,
            '',
            'The link expires in 1 hour.',
            '',
            "If you didn't request this, you can ignore this email. Your password stays the same.",
            '',
            'PyQuiz',
        ].join('\n'),
        html: `<p>Hello,</p>
<p>A password reset was requested for your PyQuiz account on ${safeSite}.
To choose a new password, open this link:</p>
<p><a href="${safeUrl}">${safeUrl}</a></p>
<p>The link expires in 1 hour.</p>
<p>If you didn't request this, you can ignore this email. Your password stays the same.</p>
<p>PyQuiz</p>`,
        replyTo: process.env.EMAIL_USER,
    };

    await transporter.sendMail(mailOptions);
};

module.exports = {
    sendContactEmail,
    sendPasswordResetEmail
};