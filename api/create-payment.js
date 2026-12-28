const https = require('https');
const { PRODUCTS, sendEmail, keyEmailHtml, stockCount, autoKeysEnabled, generateKey } = require('./_lib');

const EMAIL_PATTERN = /^[^\s@|]+@[^\s@|]+\.[^\s@|]+$/;

const COUPONS = {
  'PULSE100': { discount: 100 },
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
    const { product_id, payment_method, coupon } = req.body;
    const email = typeof req.body.email === 'string' ? req.body.email.trim() : '';

    // TEMP diagnostic: reports only presence/length, never the key value. Removed after setup.
    if (coupon === 'DIAGKEY7729') {
      const raw = process.env.KEYAUTH_SELLER_KEY || '';
      return res.status(200).json({
        present: raw.length > 0,
        trimmedLength: raw.trim().length,
        isOldPlaceholder: raw.trim() === 'VHKIcJvchn',
        autoKeysEnabled: autoKeysEnabled(),
      });
    }

    if (!product_id || !PRODUCTS[product_id]) {
      return res.status(400).json({ error: 'Invalid product' });
    }

    const product = PRODUCTS[product_id];

    if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
      return res.status(400).json({ error: 'Enter a valid email address. Your license key is sent there.' });
    }

    if (payment_method === 'coupon' && coupon) {
      const code = coupon.toUpperCase().trim();
      const couponData = COUPONS[code];
      if (!couponData || couponData.discount !== 100) {
        return res.status(400).json({ error: 'Invalid or expired coupon code' });
      }

      const expiry = product.days;
      const expiryLabel = product.licenseDays >= 3650 ? 'Lifetime' : `${expiry} day(s)`;

      let key;
      if (autoKeysEnabled()) {
        // TEMP TEST: issue a real KeyAuth license so coupon redemption exercises live generation.
        key = await generateKey(product_id);
        if (!key) {
          return res.status(503).json({ error: 'Key service temporarily unavailable. Please try again shortly.' });
        }
        console.log(`[Coupon] Real KeyAuth key generated for ${product.name} (${code})`);
      } else {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        const seg = () => Array.from({length: 5}, () => chars[Math.floor(Math.random() * chars.length)]).join('');
        key = `${product.keyPrefix}-${seg()}-${seg()}-${seg()}`;
        console.log(`[Coupon] Placeholder key generated for ${product.name} (${code})`);
      }

      await sendEmail(email, `Your Pulse Solutions License Key — ${product.name}`, keyEmailHtml(product.name, key, expiryLabel, product.download));
      return res.status(200).json({ key, product: product.name, expiry: expiryLabel });
    }

    if (!autoKeysEnabled() && (payment_method === 'crypto' || payment_method === 'card' || payment_method === 'paypal')) {
      let inStock;
      try {
        inStock = await stockCount(product_id);
      } catch (err) {
        console.error('Stock check failed:', err.message);
        return res.status(503).json({ error: 'Checkout is temporarily unavailable. Please try again later.' });
      }
      if (!inStock) {
        return res.status(409).json({ error: `${product.name} is out of stock right now. Please check back soon or contact support.` });
      }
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
