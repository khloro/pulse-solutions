const https = require('https');
const { PRODUCTS, sendEmail, keyEmailHtml, stockCount, autoKeysEnabled, generateKey } = require('./_lib');

const EMAIL_PATTERN = /^[^\s@|]+@[^\s@|]+\.[^\s@|]+$/;

// Coupon codes customers can enter at checkout. The KEY is the code they type
// (matched case-insensitively); `discount` is the percent off (1-100).
//   100  -> free: issues a non-functional placeholder key, never a real license.
//   1-99 -> that percent off the real amount charged (Stripe / NOWPayments).
// Add a code by adding a line here, e.g.  'SAVE20': { discount: 20 }
const COUPONS = {
  'PULSE100': { discount: 100 },
  // The owner's own test purchase: the Leonida 7-day key at $0.50, the least Stripe will charge.
  // `only` limits a code to the listed products. Remove this code once the test is done.
  'LEOTEST-U4C3EB': { discount: 90, only: ['sixm-7day'] },
};

function nowPaymentsInvoice(apiKey, product, productId, customerEmail) {
  return new Promise((resolve, reject) => {
    const invoiceData = {
      price_amount: product.price,
      price_currency: 'usd',
      order_id: productId,
      order_description: customerEmail ? `${product.name}||${customerEmail}` : product.name,
      ipn_callback_url: 'https://www.pulsesolutions.fyi/api/webhook',
      success_url: 'https://www.pulsesolutions.fyi/?payment=success',
      cancel_url: 'https://www.pulsesolutions.fyi/?payment=cancel',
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
      'success_url': 'https://www.pulsesolutions.fyi/?payment=success',
      'cancel_url': 'https://www.pulsesolutions.fyi/?payment=cancel',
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

    if (!product_id || product_id === 'rustinternal-90day' || !PRODUCTS[product_id]) {
      return res.status(400).json({ error: 'Invalid product' });
    }

    const product = PRODUCTS[product_id];

    if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
      return res.status(400).json({ error: 'Enter a valid email address. Your license key is sent there.' });
    }

    // --- Coupon handling (applies to any payment method) ---
    // `discount` in COUPONS is the percent off. 100% issues a free placeholder key;
    // a partial discount reduces the real amount charged below.
    let discountPct = 0;
    if (coupon) {
      const couponData = COUPONS[String(coupon).toUpperCase().trim()];
      if (!couponData || (couponData.only && !couponData.only.includes(product_id))) {
        return res.status(400).json({ error: 'Invalid or expired coupon code' });
      }
      discountPct = Math.max(0, Math.min(100, Number(couponData.discount) || 0));
    }

    if (payment_method === 'coupon' || discountPct >= 100) {
      if (discountPct < 100) {
        return res.status(400).json({ error: 'Invalid or expired coupon code' });
      }

      const expiry = product.days;
      const expiryLabel = product.licenseDays >= 3650 ? 'Lifetime' : `${expiry} day(s)`;

      // Coupon redemptions always issue a non-functional placeholder, never a real
      // license — real keys are generated only for paid orders.
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const seg = () => Array.from({length: 5}, () => chars[Math.floor(Math.random() * chars.length)]).join('');
      const key = `${product.keyPrefix}-${seg()}-${seg()}-${seg()}`;
      console.log(`[Coupon] Placeholder key generated for ${product.name} (100% off)`);

      await sendEmail(email, `Your Pulse Solutions License Key — ${product.name}`, keyEmailHtml(product.name, key, expiryLabel, product.download));
      return res.status(200).json({ key, product: product.name, expiry: expiryLabel });
    }

    // Apply a partial discount (if any) to the amount the customer is charged.
    const discountedPrice = Math.round(product.price * (1 - discountPct / 100) * 100) / 100;
    if (discountPct > 0 && discountedPrice < 0.50) {
      return res.status(400).json({ error: "This coupon can't be applied to this item." });
    }
    const checkoutProduct = discountPct > 0
      ? Object.assign({}, product, { price: discountedPrice, name: `${product.name} (${discountPct}% off)` })
      : product;

    if (!autoKeysEnabled(product_id) && (payment_method === 'crypto' || payment_method === 'card' || payment_method === 'paypal')) {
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

      const invoice = await nowPaymentsInvoice(apiKey, checkoutProduct, product_id, email);
      if (invoice.invoice_url) {
        return res.status(200).json({ url: invoice.invoice_url });
      }
      console.error('NOWPayments error:', invoice);
      return res.status(500).json({ error: 'Failed to create crypto payment' });
    }

    if (payment_method === 'card' || payment_method === 'paypal') {
      const secretKey = process.env.STRIPE_SECRET_KEY;
      if (!secretKey) return res.status(500).json({ error: 'Stripe not configured' });

      const session = await stripeCheckout(secretKey, checkoutProduct, product_id, email);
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
