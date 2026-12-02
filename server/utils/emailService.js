const nodemailer = require('nodemailer');

/**
 * Checks whether genuine SMTP credentials exist in server/.env
 * (ignores sample placeholder values such as "your_email...").
 */
const isSmtpConfigured = () => {
  const host = (process.env.SMTP_HOST || '').trim();
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  if (!host || !user || !pass) return false;
  const lowerUser = user.toLowerCase();
  const lowerPass = pass.toLowerCase();
  if (
    lowerUser.startsWith('your') ||
    lowerUser.includes('example') ||
    lowerPass.startsWith('your') ||
    lowerPass === 'changeme'
  ) {
    return false;
  }
  return true;
};

/**
 * Sends a transactional email via configured SMTP, falling back to Ethereal
 * or local console output if SMTP is not configured in development.
 */
const sendMailWithFallback = async ({ to, subject, html, fallbackLabel }) => {
  if (isSmtpConfigured()) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: (process.env.SMTP_USER || '').trim(),
        pass: (process.env.SMTP_PASS || '').replace(/\s+/g, ''),
      },
    });

    await transporter.sendMail({
      from: `"ACE Studio" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
    });

    return { deliveryMode: 'smtp', previewUrl: null };
  }

  try {
    const testAccount = await nodemailer.createTestAccount();
    const transporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
    const info = await transporter.sendMail({
      from: `"ACE Studio" <${testAccount.user}>`,
      to,
      subject,
      html,
    });
    const previewUrl = nodemailer.getTestMessageUrl(info);
    console.log(`[${fallbackLabel}] Sandbox email for ${to} | Preview: ${previewUrl}`);
    return { deliveryMode: 'ethereal', previewUrl };
  } catch {
    console.log(`[${fallbackLabel}] Local fallback triggered for ${to}`);
    return { deliveryMode: 'dev_console', previewUrl: null };
  }
};

/**
 * Send a 6-digit email verification OTP for ACE account creation.
 */
exports.sendVerificationOtpEmail = async ({ to, name, code }) => {
  const displayName = name?.trim() || 'Student';
  const subject = `${code} is your ACE Verification Code`;
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; background: #171310; color: #F7F4EE; border-radius: 16px; padding: 32px; border: 1px solid #352B23;">
      <div style="margin-bottom: 20px;">
        <span style="display:inline-block; background:#9F8566; color:#FAF7F2; font-size:11px; font-weight:700; letter-spacing:0.14em; padding:5px 12px; border-radius:999px; text-transform:uppercase;">ACE · Academic &amp; Career Engine</span>
      </div>
      <h2 style="font-family: Georgia, serif; margin: 0 0 12px; font-size: 24px; color: #F7F4EE;">Verify Your Email Address</h2>
      <p style="margin: 0 0 22px; font-size: 14px; line-height: 1.6; color: #C8C0B6;">
        Hello ${displayName}, enter the 6-digit verification code below to complete your ACE student registration. This code expires in 10 minutes.
      </p>
      <div style="background: #221C17; border: 1px solid #9F8566; border-radius: 12px; padding: 18px; text-align: center; margin-bottom: 22px;">
        <span style="font-family: 'Courier New', monospace; font-size: 32px; font-weight: 800; letter-spacing: 0.25em; color: #D8B692;">${code}</span>
      </div>
      <p style="margin: 0; font-size: 12px; color: #8B8175;">
        If you did not request this verification code, you can safely ignore this email.
      </p>
    </div>
  `;

  return sendMailWithFallback({
    to,
    subject,
    html,
    fallbackLabel: 'EmailOTP',
  });
};

/**
 * Send password reset instructions containing both a 6-digit recovery code
 * and a one-click reset link.
 */
exports.sendPasswordResetEmail = async ({ to, name, code, resetUrl }) => {
  const displayName = name?.trim() || 'Student';
  const subject = `${code} is your ACE Password Reset Code`;
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; background: #171310; color: #F7F4EE; border-radius: 16px; padding: 32px; border: 1px solid #352B23;">
      <div style="margin-bottom: 20px;">
        <span style="display:inline-block; background:#9F8566; color:#FAF7F2; font-size:11px; font-weight:700; letter-spacing:0.14em; padding:5px 12px; border-radius:999px; text-transform:uppercase;">ACE · Academic &amp; Career Engine</span>
      </div>
      <h2 style="font-family: Georgia, serif; margin: 0 0 12px; font-size: 24px; color: #F7F4EE;">Reset Your Password</h2>
      <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #C8C0B6;">
        Hello ${displayName}, use the 6-digit recovery code below or click the reset button to set a new password for your ACE account. Both expire in 15 minutes.
      </p>
      <div style="background: #221C17; border: 1px solid #9F8566; border-radius: 12px; padding: 18px; text-align: center; margin-bottom: 22px;">
        <span style="font-family: 'Courier New', monospace; font-size: 32px; font-weight: 800; letter-spacing: 0.25em; color: #D8B692;">${code}</span>
      </div>
      ${
        resetUrl
          ? `<div style="text-align: center; margin-bottom: 22px;">
               <a href="${resetUrl}" style="display:inline-block; background:#FF6B00; color:#FFFFFF; text-decoration:none; font-size:13px; font-weight:700; padding:12px 24px; border-radius:10px;">Reset Password Now</a>
             </div>`
          : ''
      }
      <p style="margin: 0; font-size: 12px; color: #8B8175;">
        If you did not ask to reset your password, you can safely ignore this email and keep using your existing password.
      </p>
    </div>
  `;

  return sendMailWithFallback({
    to,
    subject,
    html,
    fallbackLabel: 'PasswordReset',
  });
};
