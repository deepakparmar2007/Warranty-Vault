import nodemailer from 'nodemailer';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatExpiryDate(date) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export async function sendReminderEmail({
  to,
  userName,
  productName,
  brand,
  expiryDate,
  daysRemaining,
  serialNumber,
}) {
  const { SMTP_HOST, SMTP_PASS, SMTP_USER } = process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    console.info(
      `Simulated warranty reminder email to ${to} for "${productName}": expires in ${daysRemaining} day(s).`,
    );
    return { simulated: true };
  }

  const configuredPort = Number.parseInt(process.env.SMTP_PORT, 10);
  const port = Number.isInteger(configuredPort) && configuredPort > 0 ? configuredPort : 587;
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  const safeProductName = escapeHtml(productName);
  const safeBrand = escapeHtml(brand || 'Not provided');
  const safeUserName = escapeHtml(userName || 'there');
  const safeSerialNumber = escapeHtml(serialNumber || 'Not provided');
  const formattedExpiryDate = escapeHtml(formatExpiryDate(expiryDate));
  const dayLabel = daysRemaining === 1 ? 'day' : 'days';

  await transporter.sendMail({
    from: SMTP_USER,
    to,
    subject: `Warranty reminder: ${productName} expires in ${daysRemaining} ${dayLabel}`,
    text: [
      `Hello ${userName || 'there'},`,
      '',
      `The warranty for ${productName} (${brand || 'brand not provided'}) expires on ${formatExpiryDate(expiryDate)}.`,
      `${daysRemaining} ${dayLabel} remaining.`,
      `Serial number: ${serialNumber || 'not provided'}`,
    ].join('\n'),
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.6;color:#0f172a;max-width:600px;margin:0 auto">
        <div style="padding:20px 24px;background:#1e1b4b;color:#fff;border-radius:12px 12px 0 0">
          <strong>Warranty Vault</strong>
        </div>
        <div style="padding:24px;border:1px solid #e2e8f0;border-top:0;border-radius:0 0 12px 12px">
          <p>Hello ${safeUserName},</p>
          <h1 style="font-size:20px;margin:16px 0 8px">Warranty expiry reminder</h1>
          <p>The recorded warranty for <strong>${safeProductName}</strong> expires in
            <strong>${daysRemaining} ${dayLabel}</strong>.</p>
          <table style="border-collapse:collapse;width:100%;margin:20px 0">
            <tr><td style="padding:8px 0;color:#64748b">Brand</td><td style="padding:8px 0">${safeBrand}</td></tr>
            <tr><td style="padding:8px 0;color:#64748b">Expiry date</td><td style="padding:8px 0">${formattedExpiryDate}</td></tr>
            <tr><td style="padding:8px 0;color:#64748b">Serial number</td><td style="padding:8px 0">${safeSerialNumber}</td></tr>
          </table>
          <p style="font-size:12px;color:#64748b">Warranty dates are based on the information you entered in Warranty Vault. Confirm coverage with the manufacturer or service center.</p>
        </div>
      </div>
    `,
  });

  return { simulated: false };
}
