const https = require('https');

const PRODUCTS = {
  'fivem-1day':       { price: 9.99,  name: 'FiveM External - 1 Day' },
  'fivem-7day':       { price: 9.99,  name: 'FiveM External - 7 Days' },
  'fivem-30day':      { price: 9.99,  name: 'FiveM External - 30 Days' },
  'fivem-lifetime':   { price: 9.99,  name: 'FiveM External - Lifetime' },
  'rust-1day':        { price: 7.99,  name: 'Rust External - 1 Day' },
  'rust-7day':        { price: 7.99,  name: 'Rust External - 7 Days' },
  'rust-30day':       { price: 7.99,  name: 'Rust External - 30 Days' },
  'rust-lifetime':    { price: 7.99,  name: 'Rust External - Lifetime' },
  'fortnite-1day':    { price: 12.99, name: 'Fortnite External - 1 Day' },
  'fortnite-7day':    { price: 12.99, name: 'Fortnite External - 7 Days' },
  'fortnite-30day':   { price: 12.99, name: 'Fortnite External - 30 Days' },
  'fortnite-lifetime':{ price: 12.99, name: 'Fortnite External - Lifetime' },
  'gtav-1day':        { price: 14.99, name: 'GTA V Internal - 1 Day' },
  'gtav-7day':        { price: 14.99, name: 'GTA V Internal - 7 Days' },
  'gtav-30day':       { price: 14.99, name: 'GTA V Internal - 30 Days' },
  'gtav-lifetime':    { price: 14.99, name: 'GTA V Internal - Lifetime' },
};

function nowPaymentsInvoice(apiKey, product, productId) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      price_amount: product.price,
      price_currency: 'usd',
      order_id: productId,
      order_description: product.name,
      ipn_callback_url: 'https://pulsesolutions.fyi/api/webhook',
      success_url: 'https://pulsesolutions.fyi/?payment=success',
      cancel_url: 'https://pulsesolutions.fyi/?payment=cancel',
    });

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

function stripeCheckout(secretKey, product, productId) {
  return new Promise((resolve, reject) => {
    const params = new URLSearchParams({
      'payment_method_types[0]': 'card',
      'payment_method_types[1]': 'paypal',
      'line_items[0][price_data][currency]': 'usd',
      'line_items[0][price_data][product_data][name]': product.name,
      'line_items[0][price_data][unit_amount]': String(Math.round(product.price * 100)),
      'line_items[0][quantity]': '1',
      'mode': 'payment',
      'success_url': 'https://pulsesolutions.fyi/?payment=success',
      'cancel_url': 'https://pulsesolutions.fyi/?payment=cancel',
      'metadata[product_id]': productId,
    });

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
    const { product_id, payment_method } = req.body;

    if (!product_id || !PRODUCTS[product_id]) {
      return res.status(400).json({ error: 'Invalid product' });
    }

    const product = PRODUCTS[product_id];

    if (payment_method === 'crypto') {
      const apiKey = process.env.NOWPAYMENTS_API_KEY;
      if (!apiKey) return res.status(500).json({ error: 'NOWPayments not configured' });

      const invoice = await nowPaymentsInvoice(apiKey, product, product_id);
      if (invoice.invoice_url) {
        return res.status(200).json({ url: invoice.invoice_url });
      }
      console.error('NOWPayments error:', invoice);
      return res.status(500).json({ error: 'Failed to create crypto payment' });
    }

    if (payment_method === 'card' || payment_method === 'paypal') {
      const secretKey = process.env.STRIPE_SECRET_KEY;
      if (!secretKey) return res.status(500).json({ error: 'Stripe not configured' });

      const session = await stripeCheckout(secretKey, product, product_id);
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
