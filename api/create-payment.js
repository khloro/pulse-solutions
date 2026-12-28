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
      res.on('end', () => {
        console.log('[Email]', res.statusCode, data);
        resolve();
      });
    });
    req.on('error', (e) => { console.error('[Email] Error:', e.message); resolve(); });
    req.write(body);
    req.end();
  });
}

function keyEmailHtml(productName, key, expiry) {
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
        <p style="color:#f7f5ff;margin:0">${expiry}</p>
      </div>
      <p style="color:#807c8e;font-size:11px;margin:16px 0 0">Your key is HWID-locked on first activation. Keep it safe and do not share it. All sales are final.</p>
      <p style="color:#807c8e;font-size:11px;margin:8px 0 0">— Pulse Solutions</p>
    </div>`;
}

const COUPONS = {
  'PULSE100': { discount: 100 },
};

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

const EXPIRY_MAP = {
  '1day': 1, '3day': 3, '7day': 7, '15day': 15, '30day': 30, '90day': 90, 'lifetime': 365, '1year': 365,
};

const PRODUCTS = {
  // Rob Run
  'robrun-1day':          { price: 4.99,   name: 'Rob Run - 1 Day' },
  'robrun-3day':          { price: 9.99,   name: 'Rob Run - 3 Days' },
  'robrun-7day':          { price: 17.99,  name: 'Rob Run - 7 Days' },
  'robrun-30day':         { price: 34.99,  name: 'Rob Run - 30 Days' },
  'robrun-lifetime':      { price: 119.00, name: 'Rob Run - Lifetime' },
  // Disconnect Cheat (Rust External)
  'disconnect-1day':      { price: 7.99,   name: 'Disconnect Cheat - 1 Day' },
  'disconnect-3day':      { price: 15.99,  name: 'Disconnect Cheat - 3 Days' },
  'disconnect-7day':      { price: 29.99,  name: 'Disconnect Cheat - 7 Days' },
  'disconnect-30day':     { price: 59.99,  name: 'Disconnect Cheat - 30 Days' },
  'disconnect-lifetime':  { price: 299.00, name: 'Disconnect Cheat - Lifetime' },
  // Rust Internal
  'rustinternal-1day':    { price: 8.99,   name: 'Rust Internal - 1 Day' },
  'rustinternal-3day':    { price: 17.99,  name: 'Rust Internal - 3 Days' },
  'rustinternal-7day':    { price: 34.99,  name: 'Rust Internal - 7 Days' },
  'rustinternal-30day':   { price: 64.99,  name: 'Rust Internal - 30 Days' },
  'rustinternal-90day':   { price: 119.99, name: 'Rust Internal - 90 Days' },
  // HWID Spoofer
  'hwid-1day':            { price: 2.99,   name: 'HWID Spoofer - 1 Day' },
  'hwid-3day':            { price: 7.99,   name: 'HWID Spoofer - 3 Days' },
  'hwid-7day':            { price: 14.99,  name: 'HWID Spoofer - 7 Days' },
  'hwid-15day':           { price: 24.99,  name: 'HWID Spoofer - 15 Days' },
  'hwid-30day':           { price: 44.99,  name: 'HWID Spoofer - 30 Days' },
  'hwid-90day':           { price: 99.99,  name: 'HWID Spoofer - 90 Days' },
  'hwid-1year':           { price: 199.99, name: 'HWID Spoofer - 1 Year' },
  // Fortnite External
  'fortnite-1day':        { price: 5.99,   name: 'Fortnite External - 1 Day' },
  'fortnite-7day':        { price: 12.99,  name: 'Fortnite External - 7 Days' },
  'fortnite-30day':       { price: 29.99,  name: 'Fortnite External - 30 Days' },
  'fortnite-lifetime':    { price: 59.99,  name: 'Fortnite External - Lifetime' },
};

function nowPaymentsInvoice(apiKey, product, productId, customerEmail) {
  return new Promise((resolve, reject) => {
    const invoiceData = {
      price_amount: product.price,
      price_currency: 'usd',
      order_id: productId,
      order_description: customerEmail ? `${product.name}||${customerEmail}` : product.name,
      ipn_callback_url: 'https://pulsesolutions.fyi/api/webhook',
      success_url: 'https://pulsesolutions.fyi/?payment=success',
      cancel_url: 'https://pulsesolutions.fyi/?payment=cancel',
    };
    const body = JSON.stringify(invoiceData);

    const options = {
      hostname: 'api.nowpayments.io',
      path: '/v1/invoice',
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch { resolve({ error: data }); }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

function stripeCheckout(secretKey, product, productId, customerEmail) {
  return new Promise((resolve, reject) => {
    const params = new URLSearchParams({
      'line_items[0][price_data][currency]': 'usd',
      'line_items[0][price_data][product_data][name]': product.name,
      'line_items[0][price_data][unit_amount]': String(Math.round(product.price * 100)),
      'line_items[0][quantity]': '1',
      'mode': 'payment',
      'success_url': 'https://pulsesolutions.fyi/?payment=success',
      'cancel_url': 'https://pulsesolutions.fyi/?payment=cancel',
      'metadata[product_id]': productId,
    });
    if (customerEmail) params.set('customer_email', customerEmail);

    const body = params.toString();
    const options = {
      hostname: 'api.stripe.com',
      path: '/v1/checkout/sessions',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${secretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(body),
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch { resolve({ error: data }); }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { product_id, payment_method, coupon, email } = req.body;

    if (!product_id || !PRODUCTS[product_id]) {
      return res.status(400).json({ error: 'Invalid product' });
    }

    const product = PRODUCTS[product_id];

    if (payment_method === 'coupon' && coupon) {
      const code = coupon.toUpperCase().trim();
      const couponData = COUPONS[code];
      if (!couponData || couponData.discount !== 100) {
        return res.status(400).json({ error: 'Invalid or expired coupon code' });
      }

      const durationKey = product_id.split('-').pop();
      const expiry = EXPIRY_MAP[durationKey] || 1;

      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const seg = () => Array.from({length: 5}, () => chars[Math.floor(Math.random() * chars.length)]).join('');
      const key = `PULSE-${seg()}-${seg()}-${seg()}`;

      console.log(`[Coupon] Key generated for ${product.name} (${code}): ${key} | Expires: ${expiry} day(s)`);
      if (email) {
        await sendEmail(email, `Your Pulse Solutions License Key — ${product.name}`, keyEmailHtml(product.name, key, `${expiry} day(s)`));
      }
      return res.status(200).json({ key, product: product.name, expiry: `${expiry} day(s)` });
    }

    if (payment_method === 'crypto') {
      const apiKey = process.env.NOWPAYMENTS_API_KEY;
      if (!apiKey) return res.status(500).json({ error: 'NOWPayments not configured' });

      const invoice = await nowPaymentsInvoice(apiKey, product, product_id, email);
      if (invoice.invoice_url) {
        return res.status(200).json({ url: invoice.invoice_url });
      }
      console.error('NOWPayments error:', invoice);
      return res.status(500).json({ error: 'Failed to create crypto payment' });
    }

    if (payment_method === 'card' || payment_method === 'paypal') {
      const secretKey = process.env.STRIPE_SECRET_KEY;
      if (!secretKey) return res.status(500).json({ error: 'Stripe not configured' });

      const session = await stripeCheckout(secretKey, product, product_id, email);
      if (session.url) {
        return res.status(200).json({ url: session.url });
      }
      console.error('Stripe error:', session);
      return res.status(500).json({ error: 'Failed to create checkout session' });
    }

    return res.status(400).json({ error: 'Invalid payment method. Use: crypto, card, or paypal' });
  } catch (err) {
    console.error('Payment error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
