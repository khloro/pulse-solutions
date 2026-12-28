const crypto = require('crypto');
const https = require('https');

function sendEmail(to, subject, html) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !to) return Promise.resolve();
  const body = JSON.stringify({
    from: 'Pulse Solutions <orders@pulsesolutions.fyi>',
    to: [to],
    subject,
    html,
  });
  return new Promise((resolve) => {
    const req = https.request({
      hostname: 'api.resend.com',
      path: '/emails',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    }, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => { console.log('[Email]', res.statusCode, data); resolve(); });
    });
    req.on('error', (e) => { console.error('[Email] Error:', e.message); resolve(); });
    req.write(body);
    req.end();
  });
}

function keyEmailHtml(productName, key, duration) {
  return `
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:30px;background:#13121b;color:#f7f5ff;border-radius:12px">
      <h2 style="color:#a99aff;margin:0 0 20px">Your License Key</h2>
      <p style="color:#b8b5c5;margin:0 0 16px">Thank you for your purchase from Pulse Solutions.</p>
      <div style="background:#1c1b27;border:1px solid rgba(255,255,255,.12);border-radius:8px;padding:16px;margin:0 0 16px">
        <p style="color:#a3a0b4;font-size:12px;margin:0 0 6px">Product</p>
        <p style="color:#f7f5ff;font-size:16px;font-weight:700;margin:0 0 12px">${productName}</p>
        <p style="color:#a3a0b4;font-size:12px;margin:0 0 6px">License Key</p>
        <p style="color:#4ade80;font-size:18px;font-weight:700;letter-spacing:.05em;margin:0 0 12px">${key}</p>
        <p style="color:#a3a0b4;font-size:12px;margin:0 0 6px">Duration</p>
        <p style="color:#f7f5ff;margin:0">${duration}</p>
      </div>
      <p style="color:#807c8e;font-size:11px;margin:16px 0 0">Your key is HWID-locked on first activation. Keep it safe and do not share it. All sales are final.</p>
      <p style="color:#807c8e;font-size:11px;margin:8px 0 0">— Pulse Solutions</p>
    </div>`;
}

function keyauthRequest(params) {
  return new Promise((resolve, reject) => {
    const query = new URLSearchParams(params).toString();
    const options = {
      hostname: 'keyauth.win',
      path: `/api/seller/?${query}`,
      method: 'GET',
    };
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch { resolve({ success: false, message: data }); }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

const PRODUCT_MAP = {
  // Rob Run
  'robrun-1day':          { expiry: 1,   level: 1, name: 'Rob Run',           duration: '1 Day' },
  'robrun-3day':          { expiry: 3,   level: 1, name: 'Rob Run',           duration: '3 Days' },
  'robrun-7day':          { expiry: 7,   level: 1, name: 'Rob Run',           duration: '7 Days' },
  'robrun-30day':         { expiry: 30,  level: 1, name: 'Rob Run',           duration: '30 Days' },
  'robrun-lifetime':      { expiry: 365, level: 1, name: 'Rob Run',           duration: 'Lifetime' },
  // Disconnect Cheat (Rust External)
  'disconnect-1day':      { expiry: 1,   level: 2, name: 'Disconnect Cheat',  duration: '1 Day' },
  'disconnect-3day':      { expiry: 3,   level: 2, name: 'Disconnect Cheat',  duration: '3 Days' },
  'disconnect-7day':      { expiry: 7,   level: 2, name: 'Disconnect Cheat',  duration: '7 Days' },
  'disconnect-30day':     { expiry: 30,  level: 2, name: 'Disconnect Cheat',  duration: '30 Days' },
  'disconnect-lifetime':  { expiry: 365, level: 2, name: 'Disconnect Cheat',  duration: 'Lifetime' },
  // Rust Internal
  'rustinternal-1day':    { expiry: 1,   level: 3, name: 'Rust Internal',     duration: '1 Day' },
  'rustinternal-3day':    { expiry: 3,   level: 3, name: 'Rust Internal',     duration: '3 Days' },
  'rustinternal-7day':    { expiry: 7,   level: 3, name: 'Rust Internal',     duration: '7 Days' },
  'rustinternal-30day':   { expiry: 30,  level: 3, name: 'Rust Internal',     duration: '30 Days' },
  'rustinternal-90day':   { expiry: 90,  level: 3, name: 'Rust Internal',     duration: '90 Days' },
  // HWID Spoofer
  'hwid-1day':            { expiry: 1,   level: 4, name: 'HWID Spoofer',      duration: '1 Day' },
  'hwid-3day':            { expiry: 3,   level: 4, name: 'HWID Spoofer',      duration: '3 Days' },
  'hwid-7day':            { expiry: 7,   level: 4, name: 'HWID Spoofer',      duration: '7 Days' },
  'hwid-15day':           { expiry: 15,  level: 4, name: 'HWID Spoofer',      duration: '15 Days' },
  'hwid-30day':           { expiry: 30,  level: 4, name: 'HWID Spoofer',      duration: '30 Days' },
  'hwid-90day':           { expiry: 90,  level: 4, name: 'HWID Spoofer',      duration: '90 Days' },
  'hwid-1year':           { expiry: 365, level: 4, name: 'HWID Spoofer',      duration: '1 Year' },
  // Fortnite External
  'fortnite-1day':        { expiry: 1,   level: 5, name: 'Fortnite External', duration: '1 Day' },
  'fortnite-7day':        { expiry: 7,   level: 5, name: 'Fortnite External', duration: '7 Days' },
  'fortnite-30day':       { expiry: 30,  level: 5, name: 'Fortnite External', duration: '30 Days' },
  'fortnite-lifetime':    { expiry: 365, level: 5, name: 'Fortnite External', duration: 'Lifetime' },
};

function verifyNowPayments(body, ipnSecret) {
  const sorted = Object.keys(body).sort().reduce((acc, key) => {
    acc[key] = body[key];
    return acc;
  }, {});
  const hmac = crypto.createHmac('sha512', ipnSecret).update(JSON.stringify(sorted)).digest('hex');
  return hmac;
}

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const sellerKey = process.env.KEYAUTH_SELLER_KEY;
    if (!sellerKey) {
      console.error('Missing KEYAUTH_SELLER_KEY');
      return res.status(500).json({ error: 'Server configuration error' });
    }

    const sig = req.headers['x-nowpayments-sig'];
    const stripeSig = req.headers['stripe-signature'];

    // --- NOWPayments IPN ---
    if (sig) {
      const ipnSecret = process.env.NOWPAYMENTS_IPN_SECRET;
      if (!ipnSecret) {
        console.error('Missing NOWPAYMENTS_IPN_SECRET');
        return res.status(500).json({ error: 'Server configuration error' });
      }

      const computed = verifyNowPayments(req.body, ipnSecret);
      if (computed !== sig) {
        return res.status(401).json({ error: 'Invalid NOWPayments signature' });
      }

      const { payment_status, order_id, order_description } = req.body;

      if (payment_status !== 'finished') {
        return res.status(200).json({ message: 'Payment not finished yet' });
      }

      let productId = order_id;
      let customerEmail = null;
      if (order_description && order_description.includes('||')) {
        const parts = order_description.split('||');
        customerEmail = parts[1];
      }
      if (!productId) productId = order_description ? order_description.split('||')[0] : null;
      const productConfig = PRODUCT_MAP[productId];
      if (!productConfig) {
        console.error(`Unknown product: ${productId}`);
        return res.status(200).json({ message: 'Product not mapped' });
      }

      const keyNote = `${productConfig.name} - ${productConfig.duration} | crypto | ${customerEmail || 'unknown'} | ${new Date().toISOString().split('T')[0]}`;
      const result = await keyauthRequest({
        type: 'add',
        format: 'json',
        sellerkey: sellerKey,
        expiry: String(productConfig.expiry),
        mask: 'PULSE-XXXXX-XXXXX-XXXXX',
        level: String(productConfig.level),
        amount: '1',
        note: keyNote,
      });

      if (result.success) {
        const generatedKey = result.key || (result.keys && result.keys[0]) || result.keys;
        console.log(`[NOWPayments] Key generated for ${productConfig.name} (${productConfig.duration}): ${generatedKey}`);
        if (customerEmail) {
          await sendEmail(customerEmail, `Your Pulse Solutions License Key — ${productConfig.name}`, keyEmailHtml(`${productConfig.name} - ${productConfig.duration}`, generatedKey, productConfig.duration));
        }
        return res.status(200).json({ success: true, keys: generatedKey });
      } else {
        console.error('[NOWPayments] KeyAuth error:', result.message);
        return res.status(500).json({ error: 'Failed to generate license' });
      }
    }

    // --- Stripe Webhook ---
    if (stripeSig) {
      const stripeSecret = process.env.STRIPE_WEBHOOK_SECRET;
      if (!stripeSecret) {
        console.error('Missing STRIPE_WEBHOOK_SECRET');
        return res.status(500).json({ error: 'Server configuration error' });
      }

      const payload = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
      const elements = stripeSig.split(',');
      const timestamp = elements.find(e => e.startsWith('t=')).substring(2);
      const receivedSig = elements.find(e => e.startsWith('v1=')).substring(3);
      const signedPayload = `${timestamp}.${payload}`;
      const expectedSig = crypto.createHmac('sha256', stripeSecret).update(signedPayload).digest('hex');

      if (expectedSig !== receivedSig) {
        return res.status(401).json({ error: 'Invalid Stripe signature' });
      }

      const event = JSON.parse(payload);

      if (event.type !== 'checkout.session.completed') {
        return res.status(200).json({ message: 'Event ignored' });
      }

      const session = event.data.object;
      const productId = session.metadata && session.metadata.product_id;
      const customerEmail = session.customer_email || (session.customer_details && session.customer_details.email);

      const productConfig = PRODUCT_MAP[productId];
      if (!productConfig) {
        console.error(`[Stripe] Unknown product: ${productId}`);
        return res.status(200).json({ message: 'Product not mapped' });
      }

      const keyNote = `${productConfig.name} - ${productConfig.duration} | card | ${customerEmail || 'unknown'} | ${new Date().toISOString().split('T')[0]}`;
      const result = await keyauthRequest({
        type: 'add',
        format: 'json',
        sellerkey: sellerKey,
        expiry: String(productConfig.expiry),
        mask: 'PULSE-XXXXX-XXXXX-XXXXX',
        level: String(productConfig.level),
        amount: '1',
        note: keyNote,
      });

      if (result.success) {
        const generatedKey = result.key || (result.keys && result.keys[0]) || result.keys;
        console.log(`[Stripe] Key generated for ${customerEmail} - ${productConfig.name} (${productConfig.duration}): ${generatedKey}`);
        if (customerEmail) {
          await sendEmail(customerEmail, `Your Pulse Solutions License Key — ${productConfig.name}`, keyEmailHtml(`${productConfig.name} - ${productConfig.duration}`, generatedKey, productConfig.duration));
        }
        return res.status(200).json({ success: true, keys: generatedKey });
      } else {
        console.error('[Stripe] KeyAuth error:', result.message);
        return res.status(500).json({ error: 'Failed to generate license' });
      }
    }

    return res.status(400).json({ error: 'Unknown webhook source' });
  } catch (err) {
    console.error('Webhook error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
